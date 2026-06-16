const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

(async () => {
  try {
    // Drop the old constraint
    await pool.query('ALTER TABLE team_ratings DROP CONSTRAINT IF EXISTS team_ratings_team_id_rater_user_id_key');
    console.log('Successfully dropped old unique constraint on team_ratings');
    
    // Add the new constraint
    await pool.query('ALTER TABLE team_ratings ADD CONSTRAINT team_ratings_team_id_rater_user_id_match_id_key UNIQUE (team_id, rater_user_id, match_id)');
    console.log('Successfully added new unique constraint on team_ratings');
    
    process.exit(0);
  } catch (err) {
    console.error('Error modifying constraint:', err);
    process.exit(1);
  }
})();
