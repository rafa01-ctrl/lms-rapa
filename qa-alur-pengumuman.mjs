import { mkdir } from 'node:fs/promises';

// QA alur pengumuman: kepsek buat -> guru terima & teruskan -> siswa terima.
const BASE = 'http://localhost:3000';
const HARI = Date.now().toString().slice(-6);

async function login(page, email, password) {
  // Bersihkan sesi lama SEBELUM login supaya cookie baru tidak ikut terhapus.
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

const tabel = () => Array.from(document.querySelectorAll('.table tbody tr')).map(tr =>
  Array.from(tr.children).map(td => td.innerText.replace(/\s+/g, ' ')));

export default async function run(page) {
  await mkdir('screenshots/qa', { recursive: true });
  const out = {};
  const judul = `Uji Alur Pengumuman ${HARI}`;

  // 1. GURU: tidak boleh ada tombol "Buat Pengumuman".
  await login(page, 'guru@gmail.com', 'guru123');
  await page.goto(`${BASE}/guru/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.guruBisaBuat = await page.getByRole('button', { name: 'Buat Pengumuman' }).count();

  // 2. KEPSEK: buat pengumuman untuk kelas tertentu.
  await login(page, 'kepsek@gmail.com', 'kepsek123');
  await page.goto(`${BASE}/kepsek/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Buat Pengumuman' }).click();
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(500);
  await page.locator('.modal-card input').first().fill(judul);
  await page.locator('.modal-card textarea').first().fill('Isi uji alur: kepsek -> guru -> siswa.');
  out.kelasKepsek = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    for (const o of sel.options) o.selected = false;
    const o = Array.from(sel.options)[0];
    o.selected = true;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return o.textContent;
  });
  await page.getByRole('button', { name: 'Simpan' }).click();
  await page.waitForTimeout(2500);
  out.kepsekSetelahBuat = await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    return row ? Array.from(row.children).map(td => td.innerText) : null;
  }, judul);
  await page.screenshot({ path: 'screenshots/qa/qa-alur-1-kepsek.png' });

  // 3. SISWA (kelas tujuan) BELUM melihat pengumuman ini.
  await login(page, 'siswa@gmail.com', 'siswa123');
  await page.goto(`${BASE}/siswa/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.siswaSebelumDiteruskan = await page.evaluate(j => document.body.innerText.includes(j), judul);

  // Cek juga siswa dari kelas lain (bukan tujuan) nanti tidak menerima.
  // 4. GURU: pengumuman ada di kotak masuk + tombol Teruskan aktif.
  await login(page, 'guru@gmail.com', 'guru123');
  await page.goto(`${BASE}/guru/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.guruKotakMasuk = await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    if (!row) return null;
    const btn = row.querySelector('button[title="Teruskan"], .row-actions button.btn-secondary');
    return { teks: Array.from(row.children).map(td => td.innerText), tombol: btn?.innerText, nonaktif: btn?.disabled };
  }, judul);
  await page.screenshot({ path: 'screenshots/qa/qa-alur-2-guru.png' });

  // Klik Teruskan -> konfirmasi -> jalankan.
  await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    row.querySelector('.row-actions button.btn-secondary').click();
  }, judul);
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(300);
  out.konfirmasi = await page.locator('.modal-card').innerText();
  const [resp] = await Promise.all([
    page.waitForResponse(r => r.url().includes('/api/announcements/') && r.request().method() === 'PATCH', { timeout: 20000 }).catch(() => null),
    page.locator('.modal-card').getByRole('button', { name: 'Teruskan' }).click(),
  ]);
  out.statusTeruskan = resp ? resp.status() : null;
  await page.waitForTimeout(2500);
  out.guruSetelahTeruskan = await page.evaluate(j => {
    const al = document.querySelector('.alert')?.textContent ?? null;
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    const btn = row?.querySelector('.row-actions button.btn-secondary');
    return { alert: al, status: row ? Array.from(row.children).map(td => td.innerText) : null, nonaktif: btn?.disabled };
  }, judul);
  await page.screenshot({ path: 'screenshots/qa/qa-alur-3-guru-diteruskan.png' });

  // 5. SISWA sekarang melihat pengumuman.
  await login(page, 'siswa@gmail.com', 'siswa123');
  await page.goto(`${BASE}/siswa/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.siswaSetelahDiteruskan = await page.evaluate(j => {
    const row = Array.from(document.querySelectorAll('.table tbody tr')).find(tr => tr.innerText.includes(j));
    return row ? Array.from(row.children).map(td => td.innerText) : null;
  }, judul);
  await page.screenshot({ path: 'screenshots/qa/qa-alur-4-siswa.png' });

  // 6. GURU tidak bisa mengedit pengumuman kepsek.
  await login(page, 'guru@gmail.com', 'guru123');
  const edit = await page.evaluate(async j => {
    const list = await (await fetch('/api/announcements')).json();
    const a = list.find(x => x.title === j);
    const r = await fetch('/api/announcements/' + a._id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Dibajak' }) });
    return { status: r.status, body: await r.json() };
  }, judul);
  out.guruTidakBisaEdit = edit;

  return out;
}
