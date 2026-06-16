const { Pool } = require('pg');
require('dotenv').config();
const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://neondb_owner:oF2nK1QOabWj@ep-autumn-flower-a212k660-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require' });

pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'teams'`)
.then(res => { console.log("Teams columns:", res.rows); process.exit(0); })
.catch(err => { console.error(err); process.exit(1); });
