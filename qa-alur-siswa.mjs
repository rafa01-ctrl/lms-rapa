import { mkdir } from 'node:fs/promises';

// QA: kepsek kirim ke kelas siswa demo (X PPLG 1) -> guru teruskan -> siswa demo melihat.
const BASE = 'http://localhost:3000';

async function login(page, email, password) {
  await page.context().clearCookies();
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Masuk' }).first().click();
  await page.locator('input[type="password"]').first().waitFor({ timeout: 20000 });
  await page.locator('.login-panel input').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.waitForURL(u => new URL(u).pathname === '/', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1000);
  return page.url();
}

export default async function run(page) {
  await mkdir('screenshots/qa', { recursive: true });
  const out = {};
  const judul = `Pengumuman Kelas Demo ${Date.now().toString().slice(-5)}`;

  // 1. KEPSEK pilih kelas X PPLG 1.
  out.loginKepsek = await login(page, 'kepsek@gmail.com', 'kepsek123');
  await page.goto(`${BASE}/kepsek/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);
  await page.getByRole('button', { name: 'Buat Pengumuman' }).click();
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(600);
  await page.locator('.modal-card input').first().fill(judul);
  await page.locator('.modal-card textarea').first().fill('Pengumuman uji untuk X PPLG 1.');
  out.kelas = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    const opt = Array.from(sel.options).find(o => o.textContent.trim() === 'X PPLG 1');
    if (!opt) return null;
    for (const o of sel.options) o.selected = false;
    opt.selected = true;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return opt.textContent;
  });
  await page.getByRole('button', { name: 'Simpan' }).click();
  await page.waitForTimeout(2500);

  // 2. SISWA demo BELUM melihat.
  out.loginSiswa = await login(page, 'siswa@gmail.com', 'siswa123');
  await page.goto(`${BASE}/siswa/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.siswaSebelum = await page.evaluate(j => document.body.innerText.includes(j), judul);

  // 3. GURU meneruskan.
  out.loginGuru = await login(page, 'guru@gmail.com', 'guru123');
  await page.goto(`${BASE}/guru/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.guruBisaBuat = await page.getByRole('button', { name: 'Buat Pengumuman' }).count();
  await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    row.querySelector('.row-actions button.btn-secondary').click();
  }, judul);
  await page.waitForSelector('.modal-card');
  await page.locator('.modal-card').getByRole('button', { name: 'Teruskan' }).click();
  await page.waitForTimeout(2800);
  out.guruSetelah = await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    return { alert: document.querySelector('.alert')?.textContent ?? null, teks: row ? Array.from(row.children).map(td => td.innerText) : null };
  }, judul);
  await page.screenshot({ path: 'screenshots/qa/qa-alur-guru-teruskan.png' });

  // 4. SISWA demo SEKARANG melihat.
  await login(page, 'siswa@gmail.com', 'siswa123');
  await page.goto(`${BASE}/siswa/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.siswaSesudah = await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    return { ada: document.body.innerText.includes(j), teks: row ? Array.from(row.children).map(td => td.innerText) : null };
  }, judul);
  await page.screenshot({ path: 'screenshots/qa/qa-alur-siswa-melihat.png' });

  return out;
}
