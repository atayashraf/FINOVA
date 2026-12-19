const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');

const { EXPENSE_CATEGORIES } = Transaction;

const toInt = (value, fallback, min, max) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

/**
 * Every expense category with its budget (if set) and what has been spent
 * in the given month. Defaults to the current month.
 */
const getBudgets = async (userId, { month, year } = {}) => {
  const now = new Date();
  const m = toInt(month, now.getMonth() + 1, 1, 12);
  const y = toInt(year, now.getFullYear(), 1970, 9999);

  const [budgets, spending] = await Promise.all([
    Budget.find({ userId }).lean(),
    Transaction.aggregate([
      {
        $match: {
          userId,
          type: 'expense',
          date: { $gte: new Date(y, m - 1, 1), $lt: new Date(y, m, 1) },
        },
      },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } },
    ]),
  ]);

  const limitBy = new Map(budgets.map((b) => [b.category, b.limit]));
  const spentBy = new Map(spending.map((s) => [s._id, s.spent]));

  const items = EXPENSE_CATEGORIES.map((category) => {
    const limit = limitBy.get(category) ?? null;
    const spent = spentBy.get(category) || 0;
    return {
      category,
      limit,
      spent,
      remaining: limit === null ? null : limit - spent,
      percent: limit ? Math.round((spent / limit) * 100) : null,
    };
  });

  const budgeted = items.filter((i) => i.limit !== null);
  const totalLimit = budgeted.reduce((sum, i) => sum + i.limit, 0);
  const totalSpent = budgeted.reduce((sum, i) => sum + i.spent, 0);

  return {
    month: m,
    year: y,
    budgets: items,
    totals: {
      limit: totalLimit,
      spent: totalSpent,
      remaining: totalLimit - totalSpent,
      overBudgetCount: budgeted.filter((i) => i.spent > i.limit).length,
    },
  };
};

/** Create or update the limit for a category. */
const setBudget = (userId, category, limit) =>
  Budget.findOneAndUpdate(
    { userId, category },
    { userId, category, limit: Number(limit) },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

/** Remove a category's budget. Returns the removed doc or null. */
const deleteBudget = (userId, category) =>
  Budget.findOneAndDelete({ userId, category });

module.exports = { getBudgets, setBudget, deleteBudget, EXPENSE_CATEGORIES };
