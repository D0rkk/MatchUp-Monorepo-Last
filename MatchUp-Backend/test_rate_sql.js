const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

(async () => {
  try {
    const existing = await pool.query('SELECT id FROM team_ratings WHERE team_id = 1 AND rater_user_id = 1 AND match_id = 1');
    console.log('Select query OK', existing.rows);
    
    // Test insertion (rollback)
    await pool.query('BEGIN');
    await pool.query('INSERT INTO team_ratings (team_id, rater_user_id, fair_play_rating, quality_rating, match_id) VALUES (1, 1, 5, 5, 1)');
    console.log('Insert query OK');
    
    const avgResult = await pool.query(`SELECT AVG(fair_play_rating) as avg_fp, AVG(quality_rating) as avg_q, COUNT(id) as count FROM team_ratings WHERE team_id = 1`);
    console.log('AVG query OK', avgResult.rows[0]);
    
    await pool.query('UPDATE teams SET fair_play_score = $1, quality_score = $2, rating_count = $3 WHERE id = $4', [avgResult.rows[0].avg_fp, avgResult.rows[0].avg_q, avgResult.rows[0].count, 1]);
    console.log('Update query OK');
    
    await pool.query('ROLLBACK');
    process.exit(0);
  } catch (err) {
    console.error('SQL Error:', err);
    process.exit(1);
  }
})();
