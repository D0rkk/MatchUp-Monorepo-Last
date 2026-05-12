const { Pool } = require('pg');
require('dotenv').config();

// Veritabanı bağlantı havuzu oluştur
// Bağlantı bilgisini .env dosyasından alacak
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false // Bulut bağlantıları için gerekli (Local için kapatılabilir)
    }
});

// Bağlantıyı test et
pool.connect((err, client, release) => {
    if (err) {
        return console.error('Veritabanına bağlanılamadı:', err.stack);
    }
    console.log('PostgreSQL veritabanına başarıyla bağlanıldı! 🐘');
    release();
});

module.exports = {
    query: (text, params) => pool.query(text, params),
};