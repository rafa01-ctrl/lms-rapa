import { mkdir } from 'node:fs/promises';

// Uji lewat UI: tombol Teruskan di halaman guru, termasuk pengumuman tanpa kelas tujuan.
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
  await page.waitForURL(u => new URL(u).pathname === '/', { timeout: 30000 }).catch(() => { });
  await page.waitForTimeout(1000);
}

export default async function run(page) {
  await mkdir('screenshots/qa', { recursive: true });
  const out = {};
  const tag = Date.now().toString().slice(-5);

  // Kepsek: pengumuman TANPA kelas (untuk semua siswa).
  const judul = `Semua Kelas ${tag}`;
  await login(page, 'kepsek@gmail.com', 'kepsek123');
  await page.goto(`${BASE}/kepsek/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Buat Pengumuman' }).click();
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(400);
  await page.locator('.modal-card input').first().fill(judul);
  await page.locator('.modal-card textarea').first().fill('Untuk semua kelas.');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await page.waitForTimeout(2200);

  // Guru: klik tombol Teruskan lewat UI + konfirmasi.
  await login(page, 'guru@gmail.com', 'guru123');
  await page.goto(`${BASE}/guru/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    row.querySelector('.row-actions button.btn-secondary').click();
  }, judul);
  await page.waitForSelector('.modal-card');
  const [resp] = await Promise.all([
    page.waitForResponse(r => r.url().includes('action=teruskan'), { timeout: 20000 }).catch(() => null),
    page.locator('.modal-card').getByRole('button', { name: 'Teruskan' }).click(),
  ]);
  out.statusUi = resp ? resp.status() : null;
  await page.waitForTimeout(2500);
  out.alert = await page.locator('.alert').innerText().catch(() => null);
  out.after = await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    return row ? Array.from(row.children).map(td => td.innerText).slice(0, 5) : null;
  }, judul);

  // Siswa dari dua kelas berbeda harus menerima (pengumuman jadi milik kelas guru penerus).
  const emails = await page.evaluate(async () => {
    const users = await (await fetch('/api/users')).json();
    const res = {};
    for (const u of users.filter(x => x.role === 'siswa')) if (u.classId?.name && !res[u.classId.name]) res[u.classId.name] = u.email;
    return res;
  });
  out.siswa = {};
  for (const key of ['X PPLG 1', 'X DKV 1']) {
    const email = emails[key];
    const m = email?.match(/siswa(\d+)@/);
    await login(page, email, m ? `siswa${m[1].padStart(2, '0')}` : 'siswa123');
    await page.goto(`${BASE}/siswa/pengumuman`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    out.siswa[key] = await page.evaluate(j => document.body.innerText.includes(j), judul);
  }
  await page.screenshot({ path: 'screenshots/qa/qa-alur-siswa-semua.png' });
  return out;
}
