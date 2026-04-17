import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = 5000;
const JWT_SECRET = 'dummy-major-project-secret';
const dataDir = path.join(__dirname, '../data');
const usersFile = path.join(dataDir, 'users.json');
const ordersFile = path.join(dataDir, 'orders.json');

app.use(cors());
app.use(express.json());

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
      return fallback;
    }
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

const products = [
  { id: 1, title: 'Wireless Headphones', category: 'Electronics', price: 2499, oldPrice: 3999, rating: 4.4, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', description: 'Bluetooth over-ear headphones with deep bass and long battery life.' },
  { id: 2, title: 'Smart Watch', category: 'Electronics', price: 3199, oldPrice: 4999, rating: 4.2, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80', description: 'Fitness smart watch with notifications and sleep tracking.' },
  { id: 3, title: 'Gaming Keyboard', category: 'Electronics', price: 2799, oldPrice: 3699, rating: 4.6, image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=900&q=80', description: 'RGB mechanical keyboard for gaming and coding.' },
  { id: 4, title: 'Casual Sneakers', category: 'Fashion', price: 1899, oldPrice: 2699, rating: 4.1, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80', description: 'Lightweight casual sneakers for everyday comfort.' },
  { id: 5, title: 'Denim Jacket', category: 'Fashion', price: 2299, oldPrice: 3199, rating: 4.0, image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=80', description: 'Classic denim jacket for men.' },
  { id: 6, title: 'Cookware Set', category: 'Home', price: 3499, oldPrice: 4899, rating: 4.3, image: 'https://images.unsplash.com/photo-1584990347449-a03c5e0f71b3?auto=format&fit=crop&w=900&q=80', description: 'Non-stick cookware set for modern kitchens.' },
  { id: 7, title: 'Study Chair', category: 'Furniture', price: 5799, oldPrice: 7999, rating: 4.5, image: 'https://images.unsplash.com/photo-1505843513577-22bb7d21e455?auto=format&fit=crop&w=900&q=80', description: 'Ergonomic chair for study and office work.' },
  { id: 8, title: 'Skin Care Combo', category: 'Beauty', price: 1299, oldPrice: 1799, rating: 4.4, image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=80', description: 'Daily skin care combo pack.' }
];

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: 'Token missing' });
  const token = header.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Server is running' });
});

app.get('/api/products', (req, res) => {
  const { search = '', category = 'All' } = req.query;
  const term = search.toLowerCase();
  const filtered = products.filter((p) => {
    const matchCategory = category === 'All' || p.category === category;
    const matchSearch = p.title.toLowerCase().includes(term) || p.description.toLowerCase().includes(term) || p.category.toLowerCase().includes(term);
    return matchCategory && matchSearch;
  });
  res.json(filtered);
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });
  const users = readJson(usersFile, []);
  const exists = users.find((u) => u.email === email);
  if (exists) return res.status(400).json({ message: 'User already exists' });
  const user = { id: Date.now(), name, email, password, cart: [] };
  users.push(user);
  writeJson(usersFile, users);
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const users = readJson(usersFile, []);
  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ message: 'Invalid email or password' });
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.get('/api/cart', auth, (req, res) => {
  const users = readJson(usersFile, []);
  const user = users.find((u) => u.id === req.user.id);
  res.json(user?.cart || []);
});

app.post('/api/cart', auth, (req, res) => {
  const { product, qty } = req.body;
  const users = readJson(usersFile, []);
  const userIndex = users.findIndex((u) => u.id === req.user.id);
  if (userIndex === -1) return res.status(404).json({ message: 'User not found' });

  const currentCart = users[userIndex].cart || [];
  const existing = currentCart.find((item) => item.id === product.id);
  if (existing) {
    existing.qty += qty || 1;
  } else {
    currentCart.push({ ...product, qty: qty || 1 });
  }
  users[userIndex].cart = currentCart;
  writeJson(usersFile, users);
  res.json(currentCart);
});

app.put('/api/cart/:id', auth, (req, res) => {
  const productId = Number(req.params.id);
  const { qty } = req.body;
  const users = readJson(usersFile, []);
  const userIndex = users.findIndex((u) => u.id === req.user.id);
  const cart = users[userIndex].cart || [];
  users[userIndex].cart = cart.map((item) => item.id === productId ? { ...item, qty: Math.max(1, qty) } : item);
  writeJson(usersFile, users);
  res.json(users[userIndex].cart);
});

app.delete('/api/cart/:id', auth, (req, res) => {
  const productId = Number(req.params.id);
  const users = readJson(usersFile, []);
  const userIndex = users.findIndex((u) => u.id === req.user.id);
  users[userIndex].cart = (users[userIndex].cart || []).filter((item) => item.id !== productId);
  writeJson(usersFile, users);
  res.json(users[userIndex].cart);
});

app.post('/api/payment/create-order', auth, (req, res) => {
  const { amount } = req.body;
  res.json({
    success: true,
    paymentOrderId: `DUMMY_PAY_${Date.now()}`,
    amount,
    key: 'dummy_key_for_demo'
  });
});

app.post('/api/orders', auth, (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;
  const users = readJson(usersFile, []);
  const userIndex = users.findIndex((u) => u.id === req.user.id);
  const cart = users[userIndex]?.cart || [];
  if (!cart.length) return res.status(400).json({ message: 'Cart is empty' });
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const delivery = 99;
  const tax = Math.round(subtotal * 0.18);
  const total = subtotal + delivery + tax;
  const orders = readJson(ordersFile, []);
  const order = {
    id: `ORD${Date.now()}`,
    userId: req.user.id,
    customerName: req.user.name,
    items: cart,
    shippingAddress,
    paymentMethod,
    status: 'Placed',
    total,
    createdAt: new Date().toISOString()
  };
  orders.push(order);
  writeJson(ordersFile, orders);
  users[userIndex].cart = [];
  writeJson(usersFile, users);
  res.json(order);
});

app.get('/api/orders', auth, (req, res) => {
  const orders = readJson(ordersFile, []);
  res.json(orders.filter((o) => o.userId === req.user.id).reverse());
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
