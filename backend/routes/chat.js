const express = require('express');
const router = express.Router();
const db = require('../database');

const KNOWLEDGE = {
  'bosh og\'rig\'i': "💊 Bosh og'rig'i uchun:\n• Paratsetamol 500mg — 4,500 so'm (eng xavfsiz)\n• Ibuprofen 400mg — 6,200 so'm\n\n⚠️ 3 kundan ko'p davom etsa shifokorga boring!",
  'harorat': "🌡️ Harorat tushirish:\n• 37-38°C: suv iching, dam oling\n• 38°C+: Paratsetamol yoki Ibuprofen\n• 39.5°C+: Tez tibbiy yordam chaqiring!",
  'filial': "📍 Eng yaqin filiallar:\n• Chilonzor — Bunyodkor 12A (08:00–22:00)\n• Yunusobod — Amir Temur 45 (08:00–22:00)\n• Shayxontohur — Hamza 56A (24 soat)",
  'paratsetamol': "💊 Paratsetamol narxi:\n• 500mg (10 ta) — 4,500 so'm\n• 500mg (20 ta) — 8,200 so'm",
  'vitamin': "☀️ Vitaminlar narxi:\n• D3 1000IU — 22,000 so'm\n• Vitamin C 500mg — 9,500 so'm\n• Omega-3 — 35,000 so'm\n• Magne B6 — 32,000 so'm",
  'allergiya': "🟠 Allergiya uchun:\n• Suprastin 25mg — 6,500 so'm\n• Kuniga 1-3 mahal shifokor ko'rsatmasiga ko'ra!",
  'og\'riq': "💊 Og'riq uchun:\n• Bosh → Paratsetamol 500mg\n• Mushak → Ibuprofen 400mg\n• Qorin → No-spa 40mg",
  'antibiotik': "⚠️ Antibiotiklarni faqat shifokor yozishi kerak!\n• Amoksiklav 625mg — 45,000 so'm (retsept bilan)",
  'yurak': "❤️ Yurak sog'lig'i uchun:\n• Omega-3 — 35,000 so'm\n• Magne B6 — 32,000 so'm\n• Magniy va kaliy muhim",
  'uyqu': "😴 Uyqu uchun:\n• Melatonin — 15,000 so'm\n• Valeriana ekstrakti — 12,000 so'm\n• Uyqudan 1 soat oldin qabul qiling"
};

router.post('/message', (req, res) => {
  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const lower = message.toLowerCase();
  let response = null;

  for (const [key, value] of Object.entries(KNOWLEDGE)) {
    if (lower.includes(key)) {
      response = value;
      break;
    }
  }

  if (response) {
    return res.json({ response });
  }

  db.all(
    `SELECT name, price, old_price, emoji, category, description 
     FROM drugs 
     WHERE LOWER(name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?
     LIMIT 3`,
    [`%${lower}%`, `%${lower}%`, `%${lower}%`],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (rows && rows.length > 0) {
        let text = "🔍 Topilgan dorilar:\n\n";
        rows.forEach(d => {
          text += `${d.emoji || '💊'} ${d.name} — ${d.price.toLocaleString()} so'm`;
          if (d.old_price) text += ` (chegirma: ${d.old_price.toLocaleString()})`;
          text += `\n📂 ${d.category}\n\n`;
        });
        res.json({ response: text });
      } else {
        res.json({ 
          response: "Kechirasiz, bu savolga javob topa olmadim. Iltimos, boshqa so'z bilan qayta yozing yoki dorixonadagi mutaxassislarimizdan yordam so'rang! 🏥\n\nMen quyidagi mavzularda yordam bera olaman:\n• Bosh og'rig'i\n• Harorat\n• Vitaminlar\n• Allergiya\n• Antibiotiklar\n• Filial manzillari"
        });
      }
    }
  );
});

module.exports = router;