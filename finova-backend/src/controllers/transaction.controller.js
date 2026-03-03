const Transaction = require('../models/Transaction');

/**
 * @route   POST /api/transactions
 * @desc    Create a new transaction
 */
const createTransaction = async (req, res) => {
  try {
    const { type, amount, category, note, date } = req.body;

    const transaction = await Transaction.create({
      userId: req.user._id,
      type,
      amount: Number(amount),
      category,
      note: note || '',
      date: date ? new Date(date) : new Date(),
    });

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction,
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
};

/**
 * @route   GET /api/transactions
 * @desc    Get all transactions for the authenticated user
 * @query   page, limit, type, category, startDate, endDate
 */
const getTransactions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      category,
      startDate,
      endDate,
    } = req.query;

    const query = { userId: req.user._id };

    // Filters
    if (type) query.type = type;
    if (category) query.category = category;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Transaction.countDocuments(query),
    ]);

    res.json({
      transactions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
};

/**
 * @route   GET /api/transactions/summary
 * @desc    Get financial summary (total income, expense, balance)
 */
const getSummary = async (req, res) => {
  try {
    const { month, year } = req.query;

    const matchStage = { userId: req.user._id };

    // Optional month/year filter
    if (month && year) {
      const startDate = new Date(Number(year), Number(month) - 1, 1);
      const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59);
      matchStage.date = { $gte: startDate, $lte: endDate };
    }

    const summary = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const income = summary.find((s) => s._id === 'income');
    const expense = summary.find((s) => s._id === 'expense');

    const totalIncome = income ? income.total : 0;
    const totalExpense = expense ? expense.total : 0;

    res.json({
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      transactionCount: (income?.count || 0) + (expense?.count || 0),
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
};

/**
 * @route   GET /api/transactions/analytics
 * @desc    Get analytics data (monthly breakdown, category breakdown)
 */
const getAnalytics = async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    const year = Number(req.query.year) || currentYear;

    // Monthly breakdown
    const monthlyData = await Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          date: {
            $gte: new Date(year, 0, 1),
            $lte: new Date(year, 11, 31, 23, 59, 59),
          },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    // Category breakdown
    const categoryData = await Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          date: {
            $gte: new Date(year, 0, 1),
            $lte: new Date(year, 11, 31, 23, 59, 59),
          },
        },
      },
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    // Format monthly data
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      income: 0,
      expense: 0,
    }));

    monthlyData.forEach((item) => {
      const monthEntry = months[item._id.month - 1];
      if (item._id.type === 'income') monthEntry.income = item.total;
      if (item._id.type === 'expense') monthEntry.expense = item.total;
    });

    // Format category data
    const categories = categoryData.map((item) => ({
      category: item._id.category,
      type: item._id.type,
      total: item.total,
      count: item.count,
    }));

    // Month-over-month comparison
    const currentMonth = new Date().getMonth(); // 0-indexed
    const thisMonth = months[currentMonth];
    const lastMonth = currentMonth > 0 ? months[currentMonth - 1] : null;

    let spendingChange = null;
    if (lastMonth && lastMonth.expense > 0) {
      spendingChange = Math.round(
        ((thisMonth.expense - lastMonth.expense) / lastMonth.expense) * 100
      );
    }

    res.json({
      year,
      monthly: months,
      categories,
      insights: {
        spendingChange,
        message: spendingChange
          ? spendingChange > 0
            ? `You spent ${spendingChange}% more than last month.`
            : `You spent ${Math.abs(spendingChange)}% less than last month.`
          : 'Not enough data for comparison.',
      },
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
};

/**
 * @route   DELETE /api/transactions/:id
 * @desc    Delete a transaction
 */
const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  getSummary,
  getAnalytics,
  deleteTransaction,
};
