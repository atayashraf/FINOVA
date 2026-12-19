const validator = require('validator');

const isString = (v) => typeof v === 'string';

/**
 * Validate registration input
 */
const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body;
  const errors = [];

  if (!isString(name) || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters');
  }

  if (!isString(email) || !validator.isEmail(email)) {
    errors.push('Please provide a valid email');
  }

  if (!isString(password) || password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join('. ') });
  }

  next();
};

/**
 * Validate login input
 */
const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!isString(email) || !validator.isEmail(email)) {
    errors.push('Please provide a valid email');
  }

  if (!isString(password) || !password) {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join('. ') });
  }

  next();
};

/**
 * Validate transaction input
 */
const validateTransaction = (req, res, next) => {
  const { type, amount, category, note, date } = req.body;
  const errors = [];

  if (!type || !['income', 'expense'].includes(type)) {
    errors.push('Type must be either income or expense');
  }

  const numericAmount = Number(amount);
  if (
    !['number', 'string'].includes(typeof amount) ||
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0
  ) {
    errors.push('Amount must be a positive number');
  }

  if (!isString(category) || !category) {
    errors.push('Category is required');
  }

  if (note !== undefined && note !== null && !isString(note)) {
    errors.push('Note must be text');
  }

  if (date !== undefined && date !== null && Number.isNaN(new Date(date).getTime())) {
    errors.push('Date is invalid');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join('. ') });
  }

  next();
};

module.exports = { validateRegister, validateLogin, validateTransaction };
