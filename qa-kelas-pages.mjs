import { mkdir } from 'node:fs/promises';

// QA: cek kolom Kelas pada tabel Materi, Quiz, dan Pengumuman (harus nama, bukan ObjectId).
const BASE = 'http://localhost:3000';

async function login(page, email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Masuk' }).first().click();
  await page.locator('input[type="password"]').first().waitFor({ timeout: 15000 });
  await page.locator('.login-panel input').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.waitForURL(BASE + '/', { timeout: 30000 }).catch(() => { });
}

export default async function run(page) {
  await mkdir('screenshots/qa', { recursive: true });
  const out = {};
  await login(page, 'guru@gmail.com', 'guru123');

  for (const path of ['/guru/materi', '/guru/quiz', '/guru/pengumuman']) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    await page.locator('.table tbody tr').first().waitFor({ timeout: 30000 }).catch(() => { });
    await page.waitForTimeout(1000);
    out[path] = await page.evaluate(() => {
      const head = Array.from(document.querySelectorAll('.table thead th')).map(th => th.innerText);
      const iKelas = head.findIndex(h => h.toLowerCase() === 'kelas');
      const rows = Array.from(document.querySelectorAll('.table tbody tr')).slice(0, 3);
      return { head, kelasCells: iKelas >= 0 ? rows.map(tr => tr.children[iKelas]?.innerText) : null };
    });
  }
  return out;
}
