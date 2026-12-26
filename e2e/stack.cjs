// Starts the full stack for end-to-end tests:
//   in-memory MongoDB -> real backend (built from ../hrms-backend) -> Vite dev server.
// Playwright's webServer runs this and waits for the web URL. Ctrl+C / SIGTERM stops everything.
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { MongoMemoryServer } = require('mongodb-memory-server');

const FE = path.resolve(__dirname, '..');
const BE = path.resolve(process.env.HRMS_BACKEND_DIR || path.join(FE, '..', 'hrms-backend'));
const API_PORT = process.env.E2E_API_PORT || '5100';
const WEB_PORT = process.env.E2E_WEB_PORT || '5180';
const children = [];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(url, tries = 240) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch {
      /* not up yet */
    }
    await wait(500);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function run(cmd, args, opts, label) {
  const child = spawn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
  // Per-request "info" logs are noise in test output; warnings, errors and plain text still show.
  const prefix = (chunk) =>
    String(chunk)
      .split(/\r?\n/)
      .filter((l) => l && !/"level":"(info|debug)"/.test(l))
      .forEach((l) => process.stdout.write(`[${label}] ${l}\n`));
  child.stdout.on('data', prefix);
  child.stderr.on('data', prefix);
  child.on('exit', (code) => code && process.stdout.write(`[${label}] exited with ${code}\n`));
  children.push(child);
  return child;
}

let db;
async function stop() {
  children.forEach((c) => c.kill());
  if (db) await db.stop().catch(() => {});
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

(async () => {
  if (!process.env.E2E_SKIP_BACKEND_BUILD) {
    process.stdout.write('[stack] building backend\n');
    const build = spawnSync(process.execPath, [path.join(BE, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.build.json'], {
      cwd: BE,
      stdio: 'inherit',
    });
    if (build.status !== 0) throw new Error('Backend build failed');
  }

  db = await MongoMemoryServer.create();
  const env = {
    ...process.env,
    NODE_ENV: 'development',
    PORT: API_PORT,
    MONGODB_URI: db.getUri('hrms_e2e'),
    JWT_SECRET: 'e2e-'.padEnd(64, 'x'),
    CORS_ORIGIN: `http://localhost:${WEB_PORT}`,
    ENABLE_DEMO_SEED: 'false',
    LOG_LEVEL: 'warn',
    BOOTSTRAP_ADMIN_USERNAME: 'admin',
    BOOTSTRAP_ADMIN_PASSWORD: 'Initial-Passw0rd-1',
    BOOTSTRAP_ADMIN_EMAIL: 'admin@example.test',
    BOOTSTRAP_ADMIN_NAME: 'Test Admin',
  };
  run(process.execPath, ['dist/src/server.js'], { cwd: BE, env }, 'api');
  await until(`http://localhost:${API_PORT}/health/live`);

  run(
    process.execPath,
    [path.join(FE, 'node_modules/vite/bin/vite.js'), '--port', WEB_PORT, '--strictPort'],
    { cwd: FE, env: { ...process.env, VITE_API_URL: `http://localhost:${API_PORT}/api/v1` } },
    'web',
  );
  await until(`http://localhost:${WEB_PORT}/`);
  process.stdout.write('[stack] ready\n');
})().catch(async (err) => {
  process.stdout.write(`[stack] ${err.stack || err}\n`);
  await stop();
  process.exit(1);
});
