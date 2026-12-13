import { mkdir } from 'node:fs/promises';

// QA: benar-benar mengubah pilihan kelas pada tugas, simpan, lalu cek hasilnya lewat API + tabel.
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

  const before = await page.evaluate(async () => {
    const d = await (await fetch('/api/assignments')).json();
    return { id: d[0]._id, title: d[0].title, classIds: d[0].classIds };
  });
  out.before = before;

  await page.getByRole('button', { name: /Ubah/ }).first().click();
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(400);

  // Pilih dua kelas berbeda dari yang sekarang lewat select multiple.
  out.picked = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    const opts = Array.from(sel.options).slice(0, 2);
    for (const o of sel.options) o.selected = false;
    for (const o of opts) o.selected = true;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return { ids: opts.map(o => o.value), labels: opts.map(o => o.textContent) };
  });
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Simpan' }).click();
  await page.waitForTimeout(2500);

  out.afterSaveUi = await page.evaluate(() => ({
    alert: document.querySelector('.alert')?.textContent ?? null,
    modalOpen: !!document.querySelector('.modal-card'),
  }));

  out.afterApi = await page.evaluate(async id => {
    const d = await (await fetch('/api/assignments')).json();
    const row = d.find(x => x._id === id);
    return { classIds: row?.classIds, firstRowCells: document.querySelector('.table tbody tr') ? Array.from(document.querySelector('.table tbody tr').children).map(td => td.innerText) : null };
  }, before.id);

  await page.screenshot({ path: 'screenshots/qa/qa-guru-tugas-kelas-after.png' });
  return out;
}
