const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

(async () => {
  try {
    await pool.query(`ALTER TABLE matches ADD COLUMN IF NOT EXISTS motm_home_user_id INTEGER REFERENCES users(id)`);
    await pool.query(`ALTER TABLE matches ADD COLUMN IF NOT EXISTS motm_away_user_id INTEGER REFERENCES users(id)`);
    console.log('Successfully added motm_home_user_id and motm_away_user_id to matches');
    process.exit(0);
  } catch (err) {
    console.error('Error adding columns:', err);
    process.exit(1);
  }
})();
