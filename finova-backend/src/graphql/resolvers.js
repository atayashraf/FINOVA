const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const requireAuth = (user) => {
  if (!user) throw new Error('Authentication required');
  return user;
};

const resolvers = {
  Query: {
    me: async (_, __, { user }) => {
      requireAuth(user);
      return user;
    },

    transactions: async (_, { page = 1, limit = 20, type, category }, { user }) => {
      requireAuth(user);

      const query = { userId: user._id };
      if (type) query.type = type;
      if (category) query.category = category;

      const skip = (page - 1) * limit;

      const [transactions, total] = await Promise.all([
        Transaction.find(query)
          .sort({ date: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Transaction.countDocuments(query),
      ]);

      return {
        transactions,
        total,
        page,
        pages: Math.ceil(total / limit),
      };
    },

    summary: async (_, { month, year }, { user }) => {
      requireAuth(user);

      const matchStage = { userId: user._id };

      if (month && year) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);
        matchStage.date = { $gte: startDate, $lte: endDate };
      }

      const summary = await Transaction.aggregate([
        { $match: matchStage },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]);

      const income = summary.find((s) => s._id === 'income');
      const expense = summary.find((s) => s._id === 'expense');
      const totalIncome = income ? income.total : 0;
      const totalExpense = expense ? expense.total : 0;

      return {
        totalIncome,
        totalExpense,
        balance: totalIncome - totalExpense,
        transactionCount: (income?.count || 0) + (expense?.count || 0),
      };
    },

    analytics: async (_, { year }, { user }) => {
      requireAuth(user);

      const targetYear = year || new Date().getFullYear();

      const monthlyData = await Transaction.aggregate([
        {
          $match: {
            userId: user._id,
            date: {
              $gte: new Date(targetYear, 0, 1),
              $lte: new Date(targetYear, 11, 31, 23, 59, 59),
            },
          },
        },
        {
          $group: {
            _id: { month: { $month: '$date' }, type: '$type' },
            total: { $sum: '$amount' },
          },
        },
      ]);

      const categoryData = await Transaction.aggregate([
        {
          $match: {
            userId: user._id,
            date: {
              $gte: new Date(targetYear, 0, 1),
              $lte: new Date(targetYear, 11, 31, 23, 59, 59),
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

      const months = Array.from({ length: 12 }, (_, i) => ({
        month: i + 1,
        income: 0,
        expense: 0,
      }));

      monthlyData.forEach((item) => {
        const m = months[item._id.month - 1];
        if (item._id.type === 'income') m.income = item.total;
        if (item._id.type === 'expense') m.expense = item.total;
      });

      const categories = categoryData.map((item) => ({
        category: item._id.category,
        type: item._id.type,
        total: item.total,
        count: item.count,
      }));

      const currentMonth = new Date().getMonth();
      const thisMonth = months[currentMonth];
      const lastMonth = currentMonth > 0 ? months[currentMonth - 1] : null;

      let spendingChange = null;
      if (lastMonth && lastMonth.expense > 0) {
        spendingChange = Math.round(
          ((thisMonth.expense - lastMonth.expense) / lastMonth.expense) * 100
        );
      }

      return {
        year: targetYear,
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
      };
    },
  },

  Mutation: {
    register: async (_, { name, email, password }) => {
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) throw new Error('Email already registered');

      const user = await User.create({ name, email, password });
      const token = generateToken(user._id);

      return { token, user, message: 'Registration successful' };
    },

    login: async (_, { email, password }) => {
      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      if (!user) throw new Error('Invalid email or password');

      const isMatch = await user.comparePassword(password);
      if (!isMatch) throw new Error('Invalid email or password');

      const token = generateToken(user._id);
      return { token, user, message: 'Login successful' };
    },

    createTransaction: async (_, { type, amount, category, note, date }, { user }) => {
      requireAuth(user);

      const transaction = await Transaction.create({
        userId: user._id,
        type,
        amount,
        category,
        note: note || '',
        date: date ? new Date(date) : new Date(),
      });

      return transaction;
    },

    deleteTransaction: async (_, { id }, { user }) => {
      requireAuth(user);

      const transaction = await Transaction.findOneAndDelete({
        _id: id,
        userId: user._id,
      });

      if (!transaction) throw new Error('Transaction not found');
      return { message: 'Transaction deleted successfully' };
    },

    updateProfile: async (_, args, { user }) => {
      requireAuth(user);

      const allowedFields = ['name', 'currency', 'biometricEnabled'];
      const updates = {};
      allowedFields.forEach((field) => {
        if (args[field] !== undefined) updates[field] = args[field];
      });

      const updatedUser = await User.findByIdAndUpdate(user._id, updates, {
        new: true,
        runValidators: true,
      });

      return updatedUser;
    },
  },
};

module.exports = { resolvers };
