const express = require('express');
const {
  createTransaction,
  getTransactions,
  getSummary,
  getAnalytics,
  deleteTransaction,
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
router.delete('/:id', deleteTransaction);

module.exports = router;
