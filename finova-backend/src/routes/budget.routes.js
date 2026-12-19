const express = require('express');
const {
  getBudgets,
  setBudget,
  deleteBudget,
} = require('../controllers/budget.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/', getBudgets);
router.put('/:category', setBudget);
router.delete('/:category', deleteBudget);

module.exports = router;
