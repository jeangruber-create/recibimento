const { execSync } = require('child_process');

function run(cmd) {
  return execSync(cmd, { stdio: 'pipe', encoding: 'utf8' });
}

(async () => {
  const migration = process.argv[2] || '20261208000000_system_settings';
  if (!process.env.DATABASE_URL) {
    console.log('[resolve-failed-migration] DATABASE_URL not set. skipping.');
    return;
  }

  // Ensure prisma client is generated (postinstall may run before explicit generate)
  try { run('npx prisma generate'); } catch (e) { console.log('[resolve-failed-migration] prisma generate warning:', e.message); }

  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  let action = null;
  let failed = false;
  try {
    const rows = await prisma.$queryRawUnsafe(
      "SELECT migration_name, finished_at, rolled_back_at FROM \"_prisma_migrations\" WHERE migration_name = $1 ORDER BY started_at DESC LIMIT 1",
      migration
    );
    const row = rows && rows[0];
    console.log('[resolve-failed-migration] row:', row || null);
    failed = !!row && !row.finished_at && !row.rolled_back_at;
    if (!failed) {
      console.log('[resolve-failed-migration] no failed migration to resolve. skipping.');
      return;
    }

    const tblRows = await prisma.$queryRawUnsafe("SELECT to_regclass('public.\"SystemSetting\"') as tbl");
    const tbl = tblRows && tblRows[0] ? Object.values(tblRows[0])[0] : null;
    console.log('[resolve-failed-migration] SystemSetting table:', tbl);
    action = tbl ? 'applied' : 'rolled-back';
  } finally {
    await prisma.$disconnect().catch(() => {});
  }

  console.log(`[resolve-failed-migration] resolving ${migration} as ${action}`);
  execSync(`npx prisma migrate resolve --${action} ${migration}`, { stdio: 'inherit' });
})().catch((e) => {
  console.error('[resolve-failed-migration] error:', e && e.message ? e.message : e);
  process.exit(0);
});
