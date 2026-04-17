# Amazon Style Full Stack Major Project

This project is a complete demo major project with:
- frontend in React + Vite
- backend in Node.js + Express
- working register/login
- working cart saved on backend
- working order placement
- dummy payment gateway flow
- orders page

## 1) Run backend
```bash
cd backend
npm install
npm run dev
```
Backend runs on: `http://localhost:5000`

## 2) Run frontend
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on: `http://localhost:5173`

## 3) How to test
1. Register a new account
2. Login
3. Add products to cart
4. Open cart
5. Change quantity or remove item
6. Go to checkout
7. Use dummy payment gateway
8. Order gets placed and appears in My Orders

## Dummy payment gateway note
This project uses a dummy gateway for academic demo. It does not connect to Razorpay or Stripe.
If you want, you can later replace `/api/payment/create-order` with real Razorpay or Stripe integration.

## Important
Data is stored in JSON files in `backend/data/`.
This makes the project simple to run without MySQL.
