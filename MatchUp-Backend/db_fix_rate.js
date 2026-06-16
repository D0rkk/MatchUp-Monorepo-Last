const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

(async () => {
  try {
    await pool.query(`ALTER TABLE team_ratings ADD COLUMN IF NOT EXISTS match_id INTEGER REFERENCES matches(id)`);
    console.log('Successfully added match_id to team_ratings');
    process.exit(0);
  } catch (err) {
    console.error('Error adding columns:', err);
    process.exit(1);
  }
})();
