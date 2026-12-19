const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');

/**
 * Shared transaction logic used by both the REST controllers and the
 * GraphQL resolvers, so the two APIs can never drift apart.
 */

const MAX_PAGE_SIZE = 100;
const TYPES = ['income', 'expense'];

/** Coerce a value to a positive integer within bounds, or fall back. */
const toInt = (value, fallback, { min = 1, max = Infinity } = {}) => {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
};

/** Only accept plain strings from query input (blocks `?type[$ne]=x`). */
const asString = (value) => (typeof value === 'string' ? value : undefined);

const asDate = (value) => {
  if (typeof value !== 'string' && !(value instanceof Date)) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const yearRange = (year) => ({
  $gte: new Date(year, 0, 1),
  $lte: new Date(year, 11, 31, 23, 59, 59, 999),
});

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Paginated, filtered list of a user's transactions.
 */
const listTransactions = async (userId, params = {}) => {
  const page = toInt(params.page, 1);
  const limit = toInt(params.limit, 20, { max: MAX_PAGE_SIZE });

  const query = { userId };
  const type = asString(params.type);
  const category = asString(params.category);
  if (type) query.type = type;
  if (category) query.category = category;

  const startDate = asDate(params.startDate);
  const endDate = asDate(params.endDate);
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = startDate;
    if (endDate) query.date.$lte = endDate;
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(query)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(query),
  ]);

  return {
    transactions,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

/**
 * Totals for income, expense and balance, optionally for one month.
 */
const getSummary = async (userId, { month, year } = {}) => {
  const match = { userId };
  const m = toInt(month, null, { max: 12 });
  const y = toInt(year, null, { min: 1970, max: 9999 });

  if (m && y) {
    match.date = {
      $gte: new Date(y, m - 1, 1),
      $lte: new Date(y, m, 0, 23, 59, 59, 999),
    };
  }

  const rows = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);

  const income = rows.find((r) => r._id === 'income');
  const expense = rows.find((r) => r._id === 'expense');
  const totalIncome = income?.total || 0;
  const totalExpense = expense?.total || 0;

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    transactionCount: (income?.count || 0) + (expense?.count || 0),
  };
};

/**
 * Monthly + category breakdown for a year, plus a month-over-month insight.
 */
const getAnalytics = async (userId, yearInput) => {
  const now = new Date();
  const year = toInt(yearInput, now.getFullYear(), { min: 1970, max: 9999 });

  // One query for both breakdowns.
  const [result] = await Transaction.aggregate([
    { $match: { userId, date: yearRange(year) } },
    {
      $facet: {
        monthly: [
          {
            $group: {
              _id: { month: { $month: '$date' }, type: '$type' },
              total: { $sum: '$amount' },
            },
          },
        ],
        categories: [
          {
            $group: {
              _id: { category: '$category', type: '$type' },
              total: { $sum: '$amount' },
              count: { $sum: 1 },
            },
          },
          { $sort: { total: -1 } },
        ],
      },
    },
  ]);

  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    income: 0,
    expense: 0,
  }));

  result.monthly.forEach(({ _id, total }) => {
    if (TYPES.includes(_id.type)) months[_id.month - 1][_id.type] = total;
  });

  const categories = result.categories.map(({ _id, total, count }) => ({
    category: _id.category,
    type: _id.type,
    total,
    count,
  }));

  return { year, monthly: months, categories, insights: await buildInsights(userId, now) };
};

/**
 * Compare this calendar month's spending against last month's.
 * Works across the year boundary (January vs. previous December).
 */
const buildInsights = async (userId, now) => {
  const thisStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const nextStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const rows = await Transaction.aggregate([
    { $match: { userId, type: 'expense', date: { $gte: lastStart, $lt: nextStart } } },
    {
      $group: {
        _id: { $cond: [{ $gte: ['$date', thisStart] }, 'this', 'last'] },
        total: { $sum: '$amount' },
      },
    },
  ]);

  const thisMonth = rows.find((r) => r._id === 'this')?.total || 0;
  const lastMonth = rows.find((r) => r._id === 'last')?.total || 0;

  if (lastMonth <= 0) {
    return { spendingChange: null, message: 'Not enough data for comparison.' };
  }

  const spendingChange = Math.round(((thisMonth - lastMonth) / lastMonth) * 100);
  let message;
  if (spendingChange > 0) message = `You spent ${spendingChange}% more than last month.`;
  else if (spendingChange < 0) message = `You spent ${Math.abs(spendingChange)}% less than last month.`;
  else message = 'Your spending is the same as last month.';

  return { spendingChange, message };
};

const createTransaction = (userId, { type, amount, category, note, date }) =>
  Transaction.create({
    userId,
    type,
    amount: Number(amount),
    category,
    note: note || '',
    date: asDate(date) || new Date(),
  });

/** Returns the deleted document, or null if not found / not owned. */
const deleteTransaction = async (userId, id) => {
  if (!isValidId(id)) return null;
  return Transaction.findOneAndDelete({ _id: id, userId });
};

/**
 * Update the editable fields of a transaction.
 * Returns the updated document, or null if not found / not owned.
 */
const updateTransaction = async (userId, id, fields) => {
  if (!isValidId(id)) return null;

  const updates = {};
  if (fields.type !== undefined) updates.type = fields.type;
  if (fields.amount !== undefined) updates.amount = Number(fields.amount);
  if (fields.category !== undefined) updates.category = fields.category;
  if (fields.note !== undefined) updates.note = fields.note || '';
  if (fields.date !== undefined) {
    const d = asDate(fields.date);
    if (d) updates.date = d;
  }

  return Transaction.findOneAndUpdate({ _id: id, userId }, updates, {
    new: true,
    runValidators: true,
  });
};

/**
 * Escape a value for CSV. Also neutralises spreadsheet formula injection
 * (cells starting with = + - @ are executed by Excel/Sheets).
 */
const csvCell = (value) => {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * All of a user's transactions (optionally filtered) as CSV text.
 */
const exportCsv = async (userId, params = {}) => {
  const query = { userId };
  const type = asString(params.type);
  if (type) query.type = type;

  const startDate = asDate(params.startDate);
  const endDate = asDate(params.endDate);
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = startDate;
    if (endDate) query.date.$lte = endDate;
  }

  const rows = await Transaction.find(query).sort({ date: -1 }).lean();

  const header = ['Date', 'Type', 'Category', 'Amount', 'Note'];
  const lines = rows.map((t) =>
    [
      new Date(t.date).toISOString().slice(0, 10),
      t.type,
      t.category,
      t.amount.toFixed(2),
      t.note,
    ]
      .map(csvCell)
      .join(',')
  );

  return [header.join(','), ...lines].join('\r\n') + '\r\n';
};

module.exports = {
  updateTransaction,
  exportCsv,
  listTransactions,
  getSummary,
  getAnalytics,
  createTransaction,
  deleteTransaction,
};
