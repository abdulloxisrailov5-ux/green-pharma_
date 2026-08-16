const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
  const { category, search, sort } = req.query;
  let sql = 'SELECT * FROM drugs WHERE 1=1';
  const params = [];

  if (category && category !== 'Barchasi') {
    sql += ' AND category = ?';
    params.push(category);
  }

  if (search) {
    sql += ' AND (name LIKE ? OR category LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (sort === 'asc') sql += ' ORDER BY price ASC';
  else if (sort === 'desc') sql += ' ORDER BY price DESC';
  else if (sort === 'name') sql += ' ORDER BY name ASC';
  else if (sort === 'rating') sql += ' ORDER BY rating DESC';
  else sql += ' ORDER BY id DESC';

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

router.get('/promo', (req, res) => {
  db.all('SELECT * FROM drugs WHERE old_price IS NOT NULL ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

router.get('/popular', (req, res) => {
  db.all('SELECT * FROM drugs ORDER BY rating DESC, reviews_count DESC LIMIT 6', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

router.get('/categories', (req, res) => {
  db.all('SELECT DISTINCT category FROM drugs ORDER BY category', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map(r => r.category));
  });
});

router.get('/:id', (req, res) => {
  db.get('SELECT * FROM drugs WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Drug not found' });
    res.json(row);
  });
});

router.get('/:id/reviews', (req, res) => {
  db.all(`
    SELECT r.*, u.name, u.surname 
    FROM reviews r 
    JOIN users u ON r.user_id = u.id 
    WHERE r.drug_id = ? 
    ORDER BY r.created_at DESC
  `, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

router.post('/:id/reviews', (req, res) => {
  const { user_id, rating, text } = req.body;
  const drug_id = req.params.id;

  db.run(
    `INSERT INTO reviews (drug_id, user_id, rating, text) VALUES (?, ?, ?, ?)`,
    [drug_id, user_id, rating, text],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      
      db.get(
        'SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM reviews WHERE drug_id = ?',
        [drug_id],
        (err, row) => {
          if (!err && row) {
            db.run(
              'UPDATE drugs SET rating = ?, reviews_count = ? WHERE id = ?',
              [row.avg_rating || 0, row.count || 0, drug_id]
            );
          }
        }
      );
      
      res.json({ id: this.lastID, message: 'Review added' });
    }
  );
});

module.exports = router;