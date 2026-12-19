const typeDefs = `#graphql
  type User {
    id: ID!
    name: String!
    email: String!
    currency: String!
    biometricEnabled: Boolean!
    createdAt: String!
  }

  type Transaction {
    id: ID!
    userId: ID!
    type: String!
    amount: Float!
    category: String!
    note: String
    date: String!
    createdAt: String!
  }

  type Summary {
    totalIncome: Float!
    totalExpense: Float!
    balance: Float!
    transactionCount: Int!
  }

  type MonthlyData {
    month: Int!
    income: Float!
    expense: Float!
  }

  type CategoryData {
    category: String!
    type: String!
    total: Float!
    count: Int!
  }

  type Insights {
    spendingChange: Int
    message: String!
  }

  type Analytics {
    year: Int!
    monthly: [MonthlyData!]!
    categories: [CategoryData!]!
    insights: Insights!
  }

  type AuthPayload {
    token: String!
    user: User!
    message: String!
  }

  type TransactionList {
    transactions: [Transaction!]!
    total: Int!
    page: Int!
    pages: Int!
  }

  type BudgetItem {
    category: String!
    limit: Float
    spent: Float!
    remaining: Float
    percent: Int
  }

  type BudgetTotals {
    limit: Float!
    spent: Float!
    remaining: Float!
    overBudgetCount: Int!
  }

  type BudgetOverview {
    month: Int!
    year: Int!
    budgets: [BudgetItem!]!
    totals: BudgetTotals!
  }

  type DeleteResult {
    message: String!
  }

  type Query {
    me: User
    transactions(page: Int, limit: Int, type: String, category: String): TransactionList!
    summary(month: Int, year: Int): Summary!
    analytics(year: Int): Analytics!
    budgets(month: Int, year: Int): BudgetOverview!
    exportTransactionsCsv(type: String, startDate: String, endDate: String): String!
  }

  type Mutation {
    register(name: String!, email: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    createTransaction(
      type: String!
      amount: Float!
      category: String!
      note: String
      date: String
    ): Transaction!
    updateTransaction(
      id: ID!
      type: String
      amount: Float
      category: String
      note: String
      date: String
    ): Transaction!
    deleteTransaction(id: ID!): DeleteResult!
    setBudget(category: String!, limit: Float!): BudgetItem!
    deleteBudget(category: String!): DeleteResult!
    updateProfile(name: String, currency: String, biometricEnabled: Boolean): User!
  }
`;

module.exports = { typeDefs };
