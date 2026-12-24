// Optional manual setup (the server also does this automatically). Usage: npm run db:init
require('dotenv').config();
const { getDb } = require('../config/db');
const { ensureIndexes, seedDemoUsers } = require('../config/initData');

(async () => {
  await getDb();
  await ensureIndexes();
  const seeded = await seedDemoUsers();
  console.log(seeded ? 'Database ready. Demo accounts created.' : 'Database ready. (Users already exist, nothing added.)');
  process.exit(0);
})().catch((e) => {
  console.error('Database setup failed:', e.message);
  process.exit(1);
});
