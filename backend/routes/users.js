const express = require('express');
const router = express.Router();
const db = require('../database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'green_pharma_secret_key_2026';

router.post('/register', (req, res) => {
  const { name, surname, phone, email, password } = req.body;

  if (!name || !surname || !phone || !email || !password) {
    return res.status(400).json({ error: 'All fields required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const hashed = bcrypt.hashSync(password, 10);

  db.run(
    `INSERT INTO users (name, surname, phone, email, password) VALUES (?, ?, ?, ?, ?)`,
    [name, surname, phone, email, hashed],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'Phone or email already exists' });
        }
        return res.status(500).json({ error: err.message });
      }
      
      const token = jwt.sign({ id: this.lastID, email }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ 
        id: this.lastID, 
        name, 
        surname,
        email,
        phone,
        token,
        message: 'Registration successful' 
      });
    }
  );
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ 
      id: user.id, 
      name: user.name, 
      surname: user.surname,
      email: user.email,
      phone: user.phone,
      role: user.role,
      token 
    });
  });
});

router.get('/:id', (req, res) => {
  db.get(
    'SELECT id, name, surname, phone, email, role, created_at FROM users WHERE id = ?',
    [req.params.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(404).json({ error: 'User not found' });
      res.json(row);
    }
  );
});

router.put('/:id', (req, res) => {
  const { name, surname, phone, email } = req.body;
  
  db.run(
    'UPDATE users SET name = ?, surname = ?, phone = ?, email = ? WHERE id = ?',
    [name, surname, phone, email, req.params.id],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'Phone or email already exists' });
        }
        return res.status(500).json({ error: err.message });
      }
      if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
      res.json({ message: 'User updated' });
    }
  );
});

router.get('/:id/favorites', (req, res) => {
  db.all(
    `SELECT d.* FROM drugs d 
     JOIN favorites f ON f.drug_id = d.id 
     WHERE f.user_id = ?`,
    [req.params.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

router.post('/:id/favorites', (req, res) => {
  const { drug_id } = req.body;
  const user_id = req.params.id;

  db.get(
    'SELECT * FROM favorites WHERE user_id = ? AND drug_id = ?',
    [user_id, drug_id],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      
      if (row) {
        db.run(
          'DELETE FROM favorites WHERE user_id = ? AND drug_id = ?',
          [user_id, drug_id],
          (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ favorited: false });
          }
        );
      } else {
        db.run(
          'INSERT INTO favorites (user_id, drug_id) VALUES (?, ?)',
          [user_id, drug_id],
          (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ favorited: true });
          }
        );
      }
    }
  );
});

router.get('/:id/reminders', (req, res) => {
  db.all(
    'SELECT * FROM reminders WHERE user_id = ? ORDER BY time ASC',
    [req.params.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

router.post('/:id/reminders', (req, res) => {
  const { drug_name, dose, time, days } = req.body;
  const user_id = req.params.id;

  db.run(
    `INSERT INTO reminders (user_id, drug_name, dose, time, days) VALUES (?, ?, ?, ?, ?)`,
    [user_id, drug_name, dose, time, days],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Reminder added' });
    }
  );
});

router.put('/reminders/:id', (req, res) => {
  const { active } = req.body;
  db.run(
    'UPDATE reminders SET active = ? WHERE id = ?',
    [active ? 1 : 0, req.params.id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Reminder not found' });
      res.json({ message: 'Reminder updated' });
    }
  );
});

router.delete('/reminders/:id', (req, res) => {
  db.run('DELETE FROM reminders WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Reminder deleted' });
  });
});

module.exports = router;