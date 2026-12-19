/**
 * Creates (or resets) a demo account with sample data for local development.
 *
 *   npm run seed:demo
 *
 * Login:  demo@finova.app / Demo@1234
 *
 * Re-running wipes and recreates ONLY the demo user's data.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Transaction = require('../src/models/Transaction');
const Budget = require('../src/models/Budget');

const DEMO = {
  name: 'Demo User',
  email: 'demo@finova.app',
  password: 'Demo@1234',
  currency: 'INR',
};

// Monthly pattern: [type, category, amount, note, dayOfMonth]
const MONTHLY = [
  ['income', 'Salary', 85000, 'Monthly salary', 1],
  ['income', 'Freelance', 12000, 'Website project', 18],
  ['expense', 'Bills', 18000, 'Rent', 2],
  ['expense', 'Bills', 2400, 'Electricity + internet', 6],
  ['expense', 'Food', 3200, 'Groceries', 4],
  ['expense', 'Food', 850, 'Dinner with friends', 9],
  ['expense', 'Food', 2900, 'Groceries', 15],
  ['expense', 'Food', 640, 'Lunch', 17],
  ['expense', 'Transport', 1500, 'Metro card recharge', 3],
  ['expense', 'Transport', 420, 'Cab to airport', 12],
  ['expense', 'Shopping', 4200, 'New shoes', 10],
  ['expense', 'Entertainment', 649, 'Streaming subscription', 5],
  ['expense', 'Entertainment', 900, 'Movie night', 14],
  ['expense', 'Health', 1200, 'Pharmacy', 8],
  ['expense', 'Education', 2500, 'Online course', 11],
];

const BUDGETS = [
  ['Food', 8000],
  ['Shopping', 5000],
  ['Entertainment', 1500],
  ['Transport', 2500],
  ['Bills', 21000],
];

const run = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(process.env.MONGODB_URI);

  const existing = await User.findOne({ email: DEMO.email });
  if (existing) {
    await Promise.all([
      Transaction.deleteMany({ userId: existing._id }),
      Budget.deleteMany({ userId: existing._id }),
      User.deleteOne({ _id: existing._id }),
    ]);
  }

  const user = await User.create(DEMO);

  // Last 6 months; current month only up to today. Amounts vary a little
  // month to month so charts and insights look realistic.
  const now = new Date();
  const docs = [];
  for (let back = 5; back >= 0; back--) {
    const year = now.getFullYear();
    const month = now.getMonth() - back;
    MONTHLY.forEach(([type, category, amount, note, day], i) => {
      const date = new Date(year, month, day, 10 + (i % 8), 15);
      if (date > now) return;
      const wobble = type === 'income' ? 1 : 0.8 + ((back * 7 + i * 3) % 5) / 10;
      docs.push({
        userId: user._id,
        type,
        category,
        amount: Math.round(amount * wobble),
        note,
        date,
      });
    });
  }
  // A splurge this month so a budget shows as exceeded.
  docs.push({
    userId: user._id,
    type: 'expense',
    category: 'Shopping',
    amount: 3500,
    note: 'Headphones',
    date: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 1), 19, 0),
  });

  await Transaction.insertMany(docs);
  await Budget.insertMany(
    BUDGETS.map(([category, limit]) => ({ userId: user._id, category, limit }))
  );

  console.log(`✅ Demo account ready: ${DEMO.email} / ${DEMO.password}`);
  console.log(`   ${docs.length} transactions, ${BUDGETS.length} budgets`);
};

run()
  .catch((err) => {
    console.error('❌ Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
