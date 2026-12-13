/**
 * Development "satu perintah": jalankan MongoDB in-memory + seed + Next dev.
 * Supaya setiap kali `npm run dev` dijalankan, database SELALU berisi data
 * demo — tidak pernah ada error "Email tidak terdaftar" saat login role mana pun.
 *
 * Dipanggil oleh: npm run dev  (lihat package.json)
 */
import { spawn } from 'node:child_process';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Root proyek — script ini bisa dipanggil dari folder mana pun. */
const root = join(__dirname, '..');
/** Executable tsx untuk menjalankan seed.ts. */
const tsxCli = join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');

let mongod: MongoMemoryServer | null = null;
let seedProc: ReturnType<typeof spawn> | null = null;
let devProc: ReturnType<typeof spawn> | null = null;

const stopAll = async (code = 0) => {
  try { devProc && !devProc.killed && devProc.kill(); } catch { }
  try { seedProc && !seedProc.killed && seedProc.kill(); } catch { }
  try { mongod && (await mongod.stop()); } catch { }
  process.exit(code);
};
process.on('SIGINT', () => stopAll());
process.on('SIGTERM', () => stopAll());

async function main() {
  // 1. Nyalakan MongoDB in-memory di port 27017
  mongod = await MongoMemoryServer.create({ instance: { port: 27017 } });
  const uri = mongod.getUri('lms-citra-negara');
  // Seed membaca env sebelum Next membacanya sendiri, jadi .env.local harus ditulis
  // SEBELUM seed dijalankan (dotenv tidak memuat .env.local).
  writeFileSync(join(root, '.env.local'), `MONGODB_URI=${uri}\n`);
  console.log('[dev] MongoDB in-memory aktif di', uri);

  // 2. Seed data demo (dijalankan berurutan supaya db sudah siap)
  seedProc = spawn(process.execPath, [tsxCli, join(root, 'scripts', 'seed.ts')], {
    stdio: 'inherit',
    cwd: root,
  });
  await new Promise<void>((resolve, reject) => {
    seedProc!.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`seed exit ${code}`))));
  });
  console.log('[dev] Seed selesai, semua akun siap dipakai.');

  // 3. Jalankan Next dev server
  devProc = spawn('npm', ['run', 'dev:next'], { stdio: 'inherit', shell: process.platform === 'win32', cwd: root });
  devProc.on('exit', (code) => stopAll(code ?? 0));
}

main().catch(async (e) => {
  console.error('[dev] Gagal:', e);
  await stopAll(1);
});
