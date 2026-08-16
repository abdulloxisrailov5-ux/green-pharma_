const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/user/:userId', (req, res) => {
  db.all(
    `SELECT c.*, d.name, d.price, d.old_price, d.emoji, d.image, d.stock 
     FROM cart c 
     JOIN drugs d ON c.drug_id = d.id 
     WHERE c.user_id = ?`,
    [req.params.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

router.post('/', (req, res) => {
  const { user_id, drug_id, quantity } = req.body;

  db.get(
    'SELECT * FROM cart WHERE user_id = ? AND drug_id = ?',
    [user_id, drug_id],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });

      if (row) {
        db.run(
          'UPDATE cart SET quantity = quantity + ? WHERE user_id = ? AND drug_id = ?',
          [quantity || 1, user_id, drug_id],
          function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: 'Cart updated' });
          }
        );
      } else {
        db.run(
          'INSERT INTO cart (user_id, drug_id, quantity) VALUES (?, ?, ?)',
          [user_id, drug_id, quantity || 1],
          function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, message: 'Added to cart' });
          }
        );
      }
    }
  );
});

router.put('/:id', (req, res) => {
  const { quantity } = req.body;
  
  if (quantity <= 0) {
    db.run('DELETE FROM cart WHERE id = ?', [req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Item removed' });
    });
  } else {
    db.run(
      'UPDATE cart SET quantity = ? WHERE id = ?',
      [quantity, req.params.id],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Quantity updated' });
      }
    );
  }
});

router.delete('/:id', (req, res) => {
  db.run('DELETE FROM cart WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Item removed from cart' });
  });
});

router.delete('/user/:userId/clear', (req, res) => {
  db.run('DELETE FROM cart WHERE user_id = ?', [req.params.userId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Cart cleared' });
  });
});

module.exports = router;