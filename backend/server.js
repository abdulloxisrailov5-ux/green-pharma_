require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ROUTES
const drugRoutes = require('./routes/drugs');
const userRoutes = require('./routes/users');
const orderRoutes = require('./routes/orders');
const cartRoutes = require('./routes/cart');
const chatRoutes = require('./routes/chat');
const branchRoutes = require('./routes/branches');
const blogRoutes = require('./routes/blogs');

app.use('/api/drugs', drugRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/blogs', blogRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Green Pharma API is running' });
});

app.listen(PORT, () => {
  console.log(`🚀 Green Pharma API running on http://localhost:${PORT}`);
});