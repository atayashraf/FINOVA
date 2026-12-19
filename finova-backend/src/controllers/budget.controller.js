const service = require('../services/budget.service');

const validCategory = (category) => service.EXPENSE_CATEGORIES.includes(category);

/**
 * @route   GET /api/budgets
 * @desc    Budgets with this month's spending per expense category
 * @query   month (1-12), year
 */
const getBudgets = async (req, res) => {
  try {
    res.json(await service.getBudgets(req.user._id, req.query));
  } catch (error) {
    console.error('Get budgets error:', error);
    res.status(500).json({ error: 'Failed to get budgets' });
  }
};

/**
 * @route   PUT /api/budgets/:category
 * @desc    Set (create or update) the monthly limit for a category
 * @body    { limit: number }
 */
const setBudget = async (req, res) => {
  try {
    const { category } = req.params;
    const limit = Number(req.body.limit);

    if (!validCategory(category)) {
      return res.status(400).json({ error: 'Invalid expense category' });
    }
    if (!['number', 'string'].includes(typeof req.body.limit) || !Number.isFinite(limit) || limit <= 0) {
      return res.status(400).json({ error: 'Limit must be a positive number' });
    }

    const budget = await service.setBudget(req.user._id, category, limit);
    res.json({ message: 'Budget saved', budget });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Set budget error:', error);
    res.status(500).json({ error: 'Failed to save budget' });
  }
};

/**
 * @route   DELETE /api/budgets/:category
 * @desc    Remove a category's budget
 */
const deleteBudget = async (req, res) => {
  try {
    const { category } = req.params;
    if (!validCategory(category)) {
      return res.status(400).json({ error: 'Invalid expense category' });
    }
    const removed = await service.deleteBudget(req.user._id, category);
    if (!removed) {
      return res.status(404).json({ error: 'Budget not found' });
    }
    res.json({ message: 'Budget removed' });
  } catch (error) {
    console.error('Delete budget error:', error);
    res.status(500).json({ error: 'Failed to remove budget' });
  }
};

module.exports = { getBudgets, setBudget, deleteBudget };
