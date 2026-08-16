const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/user/:userId', (req, res) => {
  db.all(
    `SELECT o.*, 
      (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as items_count
     FROM orders o 
     WHERE o.user_id = ? 
     ORDER BY o.created_at DESC`,
    [req.params.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

router.get('/:id', (req, res) => {
  db.get('SELECT * FROM orders WHERE id = ?', [req.params.id], (err, order) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    db.all(
      `SELECT oi.*, d.name, d.emoji, d.image 
       FROM order_items oi 
       JOIN drugs d ON oi.drug_id = d.id 
       WHERE oi.order_id = ?`,
      [req.params.id],
      (err, items) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ ...order, items });
      }
    );
  });
});

router.post('/', (req, res) => {
  const { user_id, items, total, address, phone, delivery_method, payment_method } = req.body;

  if (!user_id || !items || !items.length) {
    return res.status(400).json({ error: 'User and items required' });
  }

  const orderNumber = '#ORD-' + Date.now().toString().slice(-8);

  db.run(
    `INSERT INTO orders (order_number, user_id, total, address, phone, delivery_method, payment_method) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [orderNumber, user_id, total, address, phone, delivery_method, payment_method],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });

      const orderId = this.lastID;
      const stmt = db.prepare(
        `INSERT INTO order_items (order_id, drug_id, quantity, price) VALUES (?, ?, ?, ?)`
      );

      items.forEach(item => {
        stmt.run(orderId, item.drug_id, item.quantity, item.price);
      });

      stmt.finalize();
      db.run('DELETE FROM cart WHERE user_id = ?', [user_id]);

      res.json({ 
        order_id: orderId, 
        order_number: orderNumber,
        message: 'Order created successfully' 
      });
    }
  );
});

router.get('/admin/all', (req, res) => {
  db.all(
    `SELECT o.*, u.name, u.surname 
     FROM orders o 
     JOIN users u ON o.user_id = u.id 
     ORDER BY o.created_at DESC
     LIMIT 50`,
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

router.put('/admin/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  db.run(
    'UPDATE orders SET status = ? WHERE id = ?',
    [status, req.params.id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Order not found' });
      res.json({ message: 'Order status updated' });
    }
  );
});

module.exports = router;