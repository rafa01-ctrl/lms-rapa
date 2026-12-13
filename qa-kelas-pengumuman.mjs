import { mkdir } from 'node:fs/promises';

// QA: pengumuman — kelas harus tersimpan saat create & edit, dan tampil sebagai nama.
const BASE = 'http://localhost:3000';

async function login(page, email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Masuk' }).first().click();
  await page.locator('input[type="password"]').first().waitFor({ timeout: 20000 });
  await page.locator('.login-panel input').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.waitForURL(u => new URL(u).pathname === '/', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
}

export default async function run(page) {
  await mkdir('screenshots/qa', { recursive: true });
  const out = {};
  await login(page, 'guru@gmail.com', 'guru123');
  out.loggedIn = page.url();

  // Diagnosa: pengumuman mana yang boleh diedit guru ini.
  out.ann && delete out.ann;
  const dialog = [];
  page.on('dialog', d => { dialog.push(d.message()); d.accept(); });
  out.dialog = dialog;

  // Buat pengumuman baru (dengan kelas) supaya pasti milik guru ini.
  await page.goto(`${BASE}/guru/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);
  await page.getByRole('button', { name: 'Buat Pengumuman' }).click();
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(500);
  const judul = `QA Kelas ${Date.now()}`;
  await page.locator('.modal-card input').first().fill(judul);
  await page.locator('.modal-card textarea').first().fill('Isi QA untuk cek kelas.');
  await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    for (const o of sel.options) o.selected = false;
    const opts = Array.from(sel.options).slice(0, 2);
    for (const o of opts) o.selected = true;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.getByRole('button', { name: 'Simpan' }).click();
  await page.waitForTimeout(2500);
  out.created = await page.evaluate(j => {
    const head = Array.from(document.querySelectorAll('.table thead th')).map(th => th.innerText);
    const i = head.findIndex(h => h.toLowerCase() === 'kelas');
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    return { alert: document.querySelector('.alert')?.textContent ?? null, kelasCell: row ? row.children[i]?.innerText : null };
  }, judul);

  // Edit baris tersebut: ganti pilihan kelas, simpan, cek lagi.
  await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    row.querySelector('button[title="Ubah"]').click();
  }, judul);
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(500);
  out.beforeEdit = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    return Array.from(sel.selectedOptions).map(o => o.textContent);
  });
  out.picked = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    for (const o of sel.options) o.selected = false;
    const opts = Array.from(sel.options).slice(2, 4);
    for (const o of opts) o.selected = true;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return opts.map(o => o.textContent);
  });
  await page.getByRole('button', { name: 'Simpan' }).click();
  await page.waitForTimeout(2500);
  out.afterEdit = await page.evaluate(j => {
    const head = Array.from(document.querySelectorAll('.table thead th')).map(th => th.innerText);
    const i = head.findIndex(h => h.toLowerCase() === 'kelas');
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    return { alert: document.querySelector('.alert')?.textContent ?? null, kelasCell: row ? row.children[i]?.innerText : null };
  }, judul);

  // Prefill saat dibuka ulang.
  await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    row.querySelector('button[title="Ubah"]').click();
  }, judul);
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(500);
  out.reopened = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    return Array.from(sel.selectedOptions).map(o => o.textContent);
  });
  await page.screenshot({ path: 'screenshots/qa/qa-guru-pengumuman-kelas.png' });
  return out;
}
