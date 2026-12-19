# Finova – Smart Personal Finance App

> Production-ready cross-platform FinTech mobile application built with React Native (Expo), Node.js, Express, MongoDB, GraphQL, and Web3.

---

## Screenshots

<p align="center">
  <img src="screenshots/dashboard.png" alt="Dashboard" width="220" />
  <img src="screenshots/add-expense.png" alt="Add Expense" width="220" />
  <img src="screenshots/add-income.png" alt="Add Income" width="220" />
  <img src="screenshots/analytics.png" alt="Analytics" width="220" />
</p>

| Dashboard | Add Expense | Add Income | Analytics |
|:---------:|:-----------:|:----------:|:---------:|
| Balance overview, spending chart & recent transactions | Categorized expense entry with notes | Income sources like Salary, Freelance, Investment | Monthly spending bar chart & category pie chart |

---

## Features

### Core
- **Secure Authentication** — JWT + bcrypt password hashing
- **Transaction Management** — Add, edit (tap), delete (long-press), filter income & expenses
- **Budgets** — Monthly spending limit per category, progress bars, over-budget alerts on the dashboard
- **CSV Export** — Download all transactions as a spreadsheet via the share sheet
- **Dashboard** — Total balance, income, expense summaries
- **Charts & Analytics** — Monthly spending charts, category breakdown, insights
- **REST API** — Full CRUD with pagination and filtering

### Professional
- **Clean Architecture** — Organized folder structure with separation of concerns
- **Secure Storage** — JWT tokens stored with `expo-secure-store`
- **Biometric Login** — Face ID / Fingerprint authentication
- **Offline Support** — Queue transactions offline, auto-sync when online
- **Performance Optimized** — `useMemo`, `useCallback`, optimized `FlatList`, skeleton loaders

### Advanced
- **GraphQL API** — Apollo Server with full query/mutation support
- **Web3 Wallet** — Ethereum wallet creation, balance check, send transactions (Sepolia testnet)
- **Rate Limiting** — Express rate limiter for API protection
- **Input Validation** — Server-side (validator.js) + client-side (Yup + React Hook Form)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native (Expo), TypeScript |
| UI | React Native Paper, react-native-chart-kit |
| State | React Context + Custom Hooks |
| Forms | React Hook Form + Yup |
| Backend | Node.js, Express |
| Database | MongoDB + Mongoose |
| Auth | JWT, bcrypt, expo-secure-store |
| API | REST + GraphQL (Apollo Server) |
| Web3 | ethers.js (Ethereum) |
| Biometric | expo-local-authentication |
| Offline | AsyncStorage + NetInfo |

---

## Project Structure

```
Finova/
├── finova-backend/          # Node.js + Express API server
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── graphql/         # Apollo Server setup, schema, resolvers
│   │   ├── middleware/      # Auth guard, validation
│   │   ├── models/          # Mongoose schemas (User, Transaction)
│   │   ├── routes/          # Express route definitions
│   │   └── server.js        # Entry point
│   ├── .env.example
│   └── package.json
│
├── finova-mobile/           # React Native (Expo) app
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── constants/       # Colors, sizes, API config
│   │   ├── context/         # AuthContext (global state)
│   │   ├── hooks/           # useTransactions, useBiometric, useOfflineSync
│   │   ├── navigation/      # Stack + Tab navigators
│   │   ├── screens/         # All app screens
│   │   │   ├── auth/        # Splash, Login, Register
│   │   │   ├── dashboard/   # Dashboard with charts
│   │   │   ├── transactions/# List + Add transaction
│   │   │   ├── analytics/   # Charts & insights
│   │   │   ├── profile/     # Settings, biometric, currency
│   │   │   └── web3/        # Ethereum wallet
│   │   ├── services/        # API client (Axios)
│   │   ├── types/           # TypeScript interfaces
│   │   └── utils/           # Helpers, validation schemas
│   ├── App.tsx              # Entry point
│   └── package.json
│
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- Expo CLI: `npm install -g expo-cli`
- Android Studio / Xcode (for emulators)

### 1. Backend Setup

```bash
cd finova-backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm run dev
```

The server starts on `http://localhost:5000`.

**API Endpoints:**
| Method | Route                    | Description          |
|--------|--------------------------|----------------------|
| POST   | /api/auth/register       | Register new user    |
| POST   | /api/auth/login          | Login                |
| GET    | /api/user/profile        | Get user profile     |
| PUT    | /api/user/profile        | Update profile       |
| POST   | /api/transactions        | Create transaction   |
| GET    | /api/transactions        | List transactions    |
| GET    | /api/transactions/summary| Financial summary    |
| GET    | /api/transactions/analytics| Analytics data     |
| PUT    | /api/transactions/:id    | Edit transaction     |
| DELETE | /api/transactions/:id    | Delete transaction   |
| GET    | /api/transactions/export | Download CSV         |
| GET    | /api/budgets             | Budgets + spending this month |
| PUT    | /api/budgets/:category   | Set a category limit |
| DELETE | /api/budgets/:category   | Remove a category limit |

**GraphQL** is available at `http://localhost:5000/graphql`.

### 2. Mobile App Setup

```bash
cd finova-mobile
npm install
```

Update `src/constants/index.ts` with your backend URL:
- Android Emulator: `http://10.0.2.2:5000/api`
- iOS Simulator: `http://localhost:5000/api`
- Physical Device: `http://<your-local-ip>:5000/api`

```bash
npx expo start
```

Scan the QR code with Expo Go, or press `a` for Android / `i` for iOS emulator.

---

## Deployment

### Backend (Render / Railway)

1. Push `finova-backend` to GitHub
2. Connect to [Render](https://render.com) or [Railway](https://railway.app)
3. Set environment variables:
   - `MONGODB_URI` — MongoDB Atlas connection string
   - `JWT_SECRET` — Strong random secret
   - `JWT_EXPIRES_IN` — e.g., `7d`
   - `NODE_ENV` — `production`
4. Deploy

### Database (MongoDB Atlas)

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Add your server IP to Network Access
3. Copy the connection string to `.env`

### Mobile App (EAS Build)

```bash
npm install -g eas-cli
eas login
eas build --platform android   # or ios
eas submit                     # to Play Store / App Store
```

---

## Security Checklist

- [x] HTTPS backend (enforced in production)
- [x] Environment variables for secrets
- [x] Password hashing with bcrypt (12 rounds)
- [x] JWT token expiry
- [x] Server-side input validation
- [x] Rate limiting (100 req/15 min)
- [x] Helmet security headers
- [x] Secure token storage (expo-secure-store)
- [x] Biometric authentication

---

## License

MIT

---

Built with ❤️ by Finova Team
