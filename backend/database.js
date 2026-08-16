const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const db = new sqlite3.Database(path.join(__dirname, 'database', 'greenpharma.db'));

db.serialize(() => {
  // USERS
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      surname TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // DRUGS
  db.run(`
    CREATE TABLE IF NOT EXISTS drugs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      old_price INTEGER,
      emoji TEXT,
      image TEXT,
      rating REAL DEFAULT 0,
      reviews_count INTEGER DEFAULT 0,
      stock INTEGER DEFAULT 10,
      rx BOOLEAN DEFAULT 0,
      description TEXT,
      maker TEXT,
      country TEXT,
      exp_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // CART
  db.run(`
    CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      drug_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (drug_id) REFERENCES drugs(id)
    )
  `);

  // ORDERS
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      total INTEGER NOT NULL,
      address TEXT,
      phone TEXT,
      delivery_method TEXT,
      payment_method TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // ORDER ITEMS
  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      drug_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (drug_id) REFERENCES drugs(id)
    )
  `);

  // FAVORITES
  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL,
      drug_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, drug_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (drug_id) REFERENCES drugs(id)
    )
  `);

  // REMINDERS
  db.run(`
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      drug_name TEXT NOT NULL,
      dose TEXT,
      time TEXT NOT NULL,
      days TEXT,
      active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // REVIEWS
  db.run(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      drug_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      rating INTEGER NOT NULL,
      text TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (drug_id) REFERENCES drugs(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // BRANCHES
  db.run(`
    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT,
      hours TEXT,
      lat REAL,
      lng REAL,
      open BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // BLOGS
  db.run(`
    CREATE TABLE IF NOT EXISTS blogs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      tag TEXT,
      excerpt TEXT,
      emoji TEXT,
      date TEXT,
      read_time TEXT,
      content TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // INSERT DEMO DATA
  db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
    if (row && row.count === 0) {
      const hashed = bcrypt.hashSync('12345678', 10);
      
      db.run(`INSERT INTO users (name, surname, phone, email, password, role) VALUES 
        ('Alisher', 'Karimov', '+998901234567', 'alisher@gmail.com', ?, 'admin'),
        ('Malika', 'Toshmatova', '+998901234568', 'malika@gmail.com', ?, 'user'),
        ('Sherzod', 'Rahimov', '+998901234569', 'sherzod@gmail.com', ?, 'user')
      `, [hashed, hashed, hashed]);

      const drugs = [
        ['Paratsetamol 500mg', "Og'riq qoldiruvchi", 4500, 6000, '💊', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.8, 234, 20, 0, "Og'riq va harorat pasaytiruvchi. Bosh og'rig'i, tish og'rig'i, gripp uchun.", "Pharmstandard", "Rossiya", "2026-12"],
        ['No-spa 40mg', 'Spazmolitik', 8200, null, '💉', 'https://images.unsplash.com/photo-1550572017-6a0b3f0b6b5a?w=200&h=200&fit=crop', 4.6, 189, 15, 0, "Ichki a'zolar spazmini bartaraf etuvchi. Qorin og'rig'i uchun.", "Sanofi", "Fransiya", "2025-08"],
        ['Mezim Forte', 'Hazm qilish', 12500, 15000, '🔴', 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=200&h=200&fit=crop', 4.5, 312, 10, 0, "Oshqozon-ichak fermentativ preparati. Ovqat hazm qilishni yaxshilaydi.", "Berlin-Chemie", "Germaniya", "2026-03"],
        ['Bromgeksin 8mg', "Nafas yo'li", 7800, null, '🟡', 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=200&h=200&fit=crop', 4.3, 156, 12, 0, "Balg'amni suyuqlashtiruvchi va yo'tal qoldiruvchi.", "Polpharma", "Polsha", "2025-10"],
        ['Vizin ko\'z tomchisi', "Ko'z dorilar", 18000, null, '👁️', 'https://images.unsplash.com/photo-1590959651373-a3db0f38a961?w=200&h=200&fit=crop', 4.7, 98, 8, 0, "Ko'z qizarishini va quruqligini yo'qotuvchi tomchi.", "Pfizer", "AQSh", "2025-06"],
        ['Amoksiklav 625mg', 'Antibiotiklar', 45000, 55000, '🔵', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.4, 267, 5, 1, "Keng spektrli antibiotik. Nafas va siydik yo'llari infeksiyalarida.", "GlaxoSmithKline", "UK", "2026-01"],
        ['Vitamin D3 1000IU', 'Vitaminlar', 22000, 28000, '☀️', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.9, 445, 20, 0, "Suyak va immunitet sog'lig'i uchun zarur vitamin.", "NOW Foods", "AQSh", "2026-07"],
        ['Omega-3 kapsulalar', 'Vitaminlar', 35000, 45000, '🐟', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.8, 523, 15, 0, "Yurak-qon tomir sog'lig'i va miya faoliyati uchun.", "Solgar", "AQSh", "2026-04"],
        ['Suprastin 25mg', 'Allergiya', 6500, null, '🟠', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.2, 178, 10, 0, "Allergiyaga qarshi preparat. Rinit va allergik reaksiyalarda.", "Egis", "Vengriya", "2025-11"],
        ['Magne B6', 'Minerallar', 32000, 40000, '💜', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.6, 298, 12, 0, "Magniy va B6 vitamini. Asab tizimini mustahkamlaydi.", "Sanofi", "Fransiya", "2026-05"],
        ['Ibuprofen 400mg', "Og'riq qoldiruvchi", 6200, null, '🟢', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.5, 203, 18, 0, "Yallig'lanishga qarshi og'riq qoldiruvchi. Artrit, mushak og'riqlari.", "Pharmstandard", "Rossiya", "2026-02"],
        ['Vitamin C 500mg', 'Vitaminlar', 9500, 14000, '🍊', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop', 4.7, 389, 25, 0, "Immunitetni mustahkamlaydi, antioksidant ta'sir.", "Nature's Bounty", "AQSh", "2026-08"]
      ];

      const stmt = db.prepare(`INSERT INTO drugs (name, category, price, old_price, emoji, image, rating, reviews_count, stock, rx, description, maker, country, exp_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      drugs.forEach(d => stmt.run(d));
      stmt.finalize();

      const branches = [
        ['Chilonzor filiali', 'Bunyodkor ko\'chasi 12A', '+998712345678', '08:00–22:00', 41.3111, 69.2797, 1],
        ['Yunusobod filiali', 'Amir Temur shoh ko\'chasi 45', '+998712345679', '08:00–22:00', 41.3222, 69.2897, 1],
        ['Sergeli filiali', 'Sergeli 7-kvartal, 23-uy', '+998712345680', '09:00–21:00', 41.2987, 69.2597, 1],
        ['Mirzo Ulug\'bek filiali', 'Mirobod ko\'chasi 88', '+998712345681', '08:00–22:00', 41.3333, 69.2997, 0],
        ['Yakkasaroy filiali', 'Mustaqillik ko\'chasi 32', '+998712345682', '08:00–23:00', 41.3444, 69.3097, 1],
        ['Shayxontohur filiali', 'Hamza ko\'chasi 56A', '+998712345683', '24 soat', 41.3555, 69.3197, 1]
      ];

      const stmt2 = db.prepare(`INSERT INTO branches (name, address, phone, hours, lat, lng, open) VALUES (?, ?, ?, ?, ?, ?, ?)`);
      branches.forEach(b => stmt2.run(b));
      stmt2.finalize();

      const blogs = [
        ["Bosh og'rig'ida qanday dori ichish kerak?", 'health', 'Sog\'liq', "Paratsetamol yoki Ibuprofen qachon qo'llaniladi? Batafsil ma'lumot.", '🧠', '12 iyun 2025', '5 daqiqa', ''],
        ["Antibiotikni to'g'ri ichish bo'yicha 7 qoida", 'drugs', 'Dorilar', "Antibiotikni noto'g'ri qabul qilish rezistentlikka olib keladi.", '🔵', '8 iyun 2025', '7 daqiqa', ''],
        ["Immunitetni kuchaytirish uchun vitaminlar", 'health', 'Sog\'liq', "Vitamin C, D3 va Zinc kombinatsiyasi immunitet uchun qanday yordam beradi?", '💪', '3 iyun 2025', '4 daqiqa', ''],
        ["Bolalar uchun harorat tushirishda nima qilish kerak?", 'kids', 'Bolalar', "38°C dan yuqori haroratda qanday harakat qilish kerak?", '🌡️', '28 may 2025', '6 daqiqa', ''],
        ["Pravosiz dieta: foyda va zarar", 'diet', 'Dieta', "Ovqatlanish rejimini o'zgartirish oldidan bilishingiz kerak bo'lgan ma'lumotlar.", '🥗', '20 may 2025', '8 daqiqa', ''],
        ["Omega-3: kim qabul qilishi kerak?", 'drugs', 'Dorilar', "Yurak-qon tomir sog'lig'i uchun Omega-3 kapsulalarining foydalari.", '🐟', '15 may 2025', '5 daqiqa', '']
      ];

      const stmt3 = db.prepare(`INSERT INTO blogs (title, category, tag, excerpt, emoji, date, read_time, content) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
      blogs.forEach(b => stmt3.run(b));
      stmt3.finalize();

      console.log('✅ Demo ma\'lumotlar qo\'shildi');
    }
  });
});

module.exports = db;