import { mkdir } from 'node:fs/promises';

// QA: cek rendering kolom Kelas di tabel tugas + perilaku edit kelas.
// node <skill>/browser.mjs http://localhost:3000/login --script ./qa-kelas-tugas.mjs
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
  await page.goto(`${BASE}/guru/tugas`, { waitUntil: 'domcontentloaded' });
  await page.locator('.table tbody tr').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(800);

  out.tableRows = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.table tbody tr')).slice(0, 3).map(tr =>
      Array.from(tr.children).slice(0, 4).map(td => td.innerText)));
  out.apiRow = await page.evaluate(async () => {
    const r = await fetch('/api/assignments');
    const d = await r.json();
    return d.slice(0, 2).map(x => ({ title: x.title, classIds: x.classIds, subject: x.subjectId }));
  });
  await page.screenshot({ path: 'screenshots/qa/qa-guru-tugas-table.png' });
  return out;
}
