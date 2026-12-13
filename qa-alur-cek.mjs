import { mkdir } from 'node:fs/promises';

// Uji alur: kepsek kirim ke berbagai kelas -> tiap guru mencoba meneruskan -> siswa di kelas itu menerima.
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
  return page.url();
}

export default async function run(page) {
  await mkdir('screenshots/qa', { recursive: true });
  const out = { steps: [] };
  const tag = Date.now().toString().slice(-5);

  // Daftar kelas + guru yang mengampu tiap kelas (diambil dari admin).
  await login(page, 'admin@gmail.com', 'admin123');
  const info = await page.evaluate(async () => {
    const [users, kelas, mapel] = await Promise.all(['/api/users', '/api/classes', '/api/subjects'].map(p => fetch(p).then(r => r.json())));
    const guruNama = Object.fromEntries(users.filter(u => u.role === 'guru').map(g => [String(g._id), g.name]));
    return {
      kelas: kelas.map(k => ({ id: String(k._id), name: k.name, wali: guruNama[String(k.homeroomTeacherId?._id ?? k.homeroomTeacherId)] ?? null })),
      wiras: mapel.map(m => ({ nama: m.name, guru: (m.teacherIds || []).map((g) => guruNama[String(g._id ?? g)]), kelas: (m.classIds || []).map(k => k.name) })),
    };
  });
  // Kelas yang tidak punya wali & tidak diajar guru demo: cari dari guru guru2.. dst.
  out.sampel = { kelas: info.kelas.slice(0, 3), mapelPertama: info.wiras.slice(0, 2) };

  // Kepsek buat satu pengumuman per 3 kelas pertama.
  await login(page, 'kepsek@gmail.com', 'kepsek123');
  await page.goto(`${BASE}/kepsek/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  const dibuat = [];
  for (const k of info.kelas.slice(0, 4)) {
    const judul = `Uji ${k.name} ${tag}`;
    await page.getByRole('button', { name: 'Buat Pengumuman' }).click();
    await page.waitForSelector('.modal-card');
    await page.waitForTimeout(400);
    await page.locator('.modal-card input').first().fill(judul);
    await page.locator('.modal-card textarea').first().fill('uji');
    const ok = await page.evaluate(nama => {
      const sel = document.querySelector('.modal-card select.multiselect');
      const opt = Array.from(sel.options).find(o => o.textContent.trim() === nama);
      if (!opt) return false;
      for (const o of sel.options) o.selected = false;
      opt.selected = true;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }, k.name);
    await page.getByRole('button', { name: 'Simpan' }).click();
    await page.waitForTimeout(1800);
    if (ok) dibuat.push({ judul, kelas: k.name });
  }
  out.dibuat = dibuat;

  // Guru demo meneruskan SEMUA pengumuman uji yang tampil di kotak masuknya.
  await login(page, 'guru@gmail.com', 'guru123');
  await page.goto(`${BASE}/guru/pengumuman`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  // Ambil id dari API + hasil PATCH langsung (jalur yang sama dengan tombol).
  out.teruskan = await page.evaluate(async tag => {
    const list = await (await fetch('/api/announcements')).json();
    const res = [];
    for (const a of list.filter(x => x.status === 'menunggu')) {
      if (!(a.title.includes('Uji') && a.title.endsWith(tag))) continue;
      const r = await fetch(`/api/announcements/${a._id}?action=teruskan`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const body = await r.json();
      res.push({ judul: a.title, kelas: (a.classIds || []).map(k => k.name).join(','), status: r.status, err: body.error });
    }
    return res;
  }, tag);

  // Setiap siswa dari kelas tujuan harus melihat pengumumannya.
  const siswaPerKelas = await page.evaluate(async () => {
    const users = await (await fetch('/api/users')).json();
    const kelas = await (await fetch('/api/classes')).json();
    const out = {};
    for (const u of users.filter(x => x.role === 'siswa')) {
      const nama = u.classId?.name;
      if (nama && !out[nama]) out[nama] = u.email;
    }
    return out;
  });

  out.verifikasiSiswa = [];
  for (const d of dibuat) {
    const email = siswaPerKelas[d.kelas];
    if (!email) { out.verifikasiSiswa.push({ kelas: d.kelas, error: 'tanpa siswa' }); continue; }
    const m = email.match(/siswa(\d+)@/);
    const pw = email === 'siswa@gmail.com' ? 'siswa123' : (m ? `siswa${m[1].padStart(2, '0')}` : 'siswa123');
    const url = await login(page, email, pw);
    await page.goto(`${BASE}/siswa/pengumuman`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const ada = await page.evaluate(j => document.body.innerText.includes(j), d.judul);
    out.verifikasiSiswa.push({ kelas: d.kelas, email, loginUrl: url, melihat: ada });
  }
  await page.screenshot({ path: 'screenshots/qa/qa-alur-cek-siswa.png' });
  return out;
}
