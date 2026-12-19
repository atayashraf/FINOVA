const mongoose = require('mongoose');
const { EXPENSE_CATEGORIES } = require('./Transaction');

/**
 * A monthly spending limit for one expense category.
 * One budget per user per category; it applies to every month.
 */
const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: EXPENSE_CATEGORIES,
        message: `Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}`,
      },
    },
    limit: {
      type: Number,
      required: [true, 'Limit is required'],
      min: [0.01, 'Limit must be greater than 0'],
    },
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
