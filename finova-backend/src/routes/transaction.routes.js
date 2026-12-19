const express = require('express');
const {
  createTransaction,
  getTransactions,
  getSummary,
  getAnalytics,
  deleteTransaction,
  updateTransaction,
  exportTransactions,
} = require('../controllers/transaction.controller');
const { protect } = require('../middleware/auth.middleware');
const { validateTransaction } = require('../middleware/validate.middleware');

const router = express.Router();

// All routes are protected
router.use(protect);

router.post('/', validateTransaction, createTransaction);
router.get('/', getTransactions);
router.get('/summary', getSummary);
router.get('/analytics', getAnalytics);
router.get('/export', exportTransactions);
router.put('/:id', validateTransaction, updateTransaction);
router.delete('/:id', deleteTransaction);

module.exports = router;
