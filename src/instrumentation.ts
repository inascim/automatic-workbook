export async function register() {
  // Only run on the Node.js server runtime (not Edge)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { migrate } = await import('drizzle-orm/better-sqlite3/migrator');
    const { getDb } = await import('@/lib/db/index');
    const { seedDefaultProfile } = await import('@/lib/db/seed');
    const { mkdirSync } = await import('fs');

    const db = getDb();
    // Run migrations from drizzle/migrations directory
    migrate(db, { migrationsFolder: './drizzle/migrations' });

    // Ensure output folder exists
    const outputDir = process.env.OUTPUT_DIR ?? './output';
    mkdirSync(outputDir, { recursive: true });

    // Seed default profile (idempotent)
    await seedDefaultProfile();
  }
}
