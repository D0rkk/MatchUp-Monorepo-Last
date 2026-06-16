const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

(async () => {
  try {
    await pool.query(`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS reference_id INTEGER`);
    console.log('Successfully added reference_id to notifications');
    process.exit(0);
  } catch (err) {
    console.error('Error adding reference_id:', err);
    process.exit(1);
  }
})();
