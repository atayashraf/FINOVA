const { GraphQLError } = require('graphql');
const User = require('../models/User');
const { generateToken } = require('../utils/token');
const service = require('../services/transaction.service');
const budgetService = require('../services/budget.service');

const requireAuth = (user) => {
  if (!user) {
    throw new GraphQLError('Authentication required', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return user;
};

const badInput = (message) =>
  new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });

/** Normalise Date values to ISO strings for the String fields in the schema. */
const toISO = (value) => (value ? new Date(value).toISOString() : null);

const resolvers = {
  // `.lean()` documents have `_id` but no `id` virtual, and dates are Date objects.
  Transaction: {
    id: (t) => String(t._id ?? t.id),
    userId: (t) => String(t.userId),
    date: (t) => toISO(t.date),
    createdAt: (t) => toISO(t.createdAt),
  },
  User: {
    id: (u) => String(u._id ?? u.id),
    createdAt: (u) => toISO(u.createdAt),
  },

  Query: {
    me: (_, __, { user }) => requireAuth(user),

    transactions: async (_, args, { user }) => {
      requireAuth(user);
      const { transactions, pagination } = await service.listTransactions(user._id, args);
      return {
        transactions,
        total: pagination.total,
        page: pagination.page,
        pages: pagination.pages,
      };
    },

    summary: (_, args, { user }) => {
      requireAuth(user);
      return service.getSummary(user._id, args);
    },

    analytics: (_, { year }, { user }) => {
      requireAuth(user);
      return service.getAnalytics(user._id, year);
    },

    budgets: (_, args, { user }) => {
      requireAuth(user);
      return budgetService.getBudgets(user._id, args);
    },

    exportTransactionsCsv: (_, args, { user }) => {
      requireAuth(user);
      return service.exportCsv(user._id, args);
    },
  },

  Mutation: {
    register: async (_, { name, email, password }) => {
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) throw badInput('Email already registered');

      try {
        const user = await User.create({ name, email, password });
        return { token: generateToken(user._id), user, message: 'Registration successful' };
      } catch (error) {
        if (error.code === 11000) throw badInput('Email already registered');
        if (error.name === 'ValidationError') throw badInput(error.message);
        throw error;
      }
    },

    login: async (_, { email, password }) => {
      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      if (!user || !(await user.comparePassword(password))) {
        throw new GraphQLError('Invalid email or password', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }
      return { token: generateToken(user._id), user, message: 'Login successful' };
    },

    createTransaction: async (_, args, { user }) => {
      requireAuth(user);
      try {
        return await service.createTransaction(user._id, args);
      } catch (error) {
        if (error.name === 'ValidationError') throw badInput(error.message);
        throw error;
      }
    },

    updateTransaction: async (_, { id, ...fields }, { user }) => {
      requireAuth(user);
      if (fields.amount !== undefined && !(fields.amount > 0)) {
        throw badInput('Amount must be a positive number');
      }
      try {
        const transaction = await service.updateTransaction(user._id, id, fields);
        if (!transaction) throw badInput('Transaction not found');
        return transaction;
      } catch (error) {
        if (error.name === 'ValidationError') throw badInput(error.message);
        throw error;
      }
    },

    setBudget: async (_, { category, limit }, { user }) => {
      requireAuth(user);
      if (!budgetService.EXPENSE_CATEGORIES.includes(category)) {
        throw badInput('Invalid expense category');
      }
      if (!(limit > 0)) throw badInput('Limit must be a positive number');
      await budgetService.setBudget(user._id, category, limit);
      const { budgets } = await budgetService.getBudgets(user._id);
      return budgets.find((b) => b.category === category);
    },

    deleteBudget: async (_, { category }, { user }) => {
      requireAuth(user);
      const removed = await budgetService.deleteBudget(user._id, category);
      if (!removed) throw badInput('Budget not found');
      return { message: 'Budget removed' };
    },

    deleteTransaction: async (_, { id }, { user }) => {
      requireAuth(user);
      const transaction = await service.deleteTransaction(user._id, id);
      if (!transaction) throw badInput('Transaction not found');
      return { message: 'Transaction deleted successfully' };
    },

    updateProfile: async (_, args, { user }) => {
      requireAuth(user);

      const allowedFields = ['name', 'currency', 'biometricEnabled'];
      const updates = {};
      allowedFields.forEach((field) => {
        if (args[field] !== undefined) updates[field] = args[field];
      });

      try {
        return await User.findByIdAndUpdate(user._id, updates, {
          new: true,
          runValidators: true,
        });
      } catch (error) {
        if (error.name === 'ValidationError') throw badInput(error.message);
        throw error;
      }
    },
  },
};

module.exports = { resolvers };
