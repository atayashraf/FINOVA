const service = require('../services/transaction.service');

/**
 * @route   POST /api/transactions
 * @desc    Create a new transaction
 */
const createTransaction = async (req, res) => {
  try {
    const transaction = await service.createTransaction(req.user._id, req.body);
    res.status(201).json({
      message: 'Transaction created successfully',
      transaction,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
};

/**
 * @route   GET /api/transactions
 * @desc    Get all transactions for the authenticated user
 * @query   page, limit (max 100), type, category, startDate, endDate
 */
const getTransactions = async (req, res) => {
  try {
    res.json(await service.listTransactions(req.user._id, req.query));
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
    res.json(await service.getSummary(req.user._id, req.query));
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
    res.json(await service.getAnalytics(req.user._id, req.query.year));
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
    const transaction = await service.deleteTransaction(req.user._id, req.params.id);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
};

/**
 * @route   PUT /api/transactions/:id
 * @desc    Edit a transaction (type, amount, category, note, date)
 */
const updateTransaction = async (req, res) => {
  try {
    const transaction = await service.updateTransaction(
      req.user._id,
      req.params.id,
      req.body
    );
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction updated successfully', transaction });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Update transaction error:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
};

/**
 * @route   GET /api/transactions/export
 * @desc    Download transactions as CSV
 * @query   type, startDate, endDate (all optional)
 */
const exportTransactions = async (req, res) => {
  try {
    const csv = await service.exportCsv(req.user._id, req.query);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="finova-transactions-${stamp}.csv"`
    );
    res.send(csv);
  } catch (error) {
    console.error('Export transactions error:', error);
    res.status(500).json({ error: 'Failed to export transactions' });
  }
};

module.exports = {
  updateTransaction,
  exportTransactions,
  createTransaction,
  getTransactions,
  getSummary,
  getAnalytics,
  deleteTransaction,
};
