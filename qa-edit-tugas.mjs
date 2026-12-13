import { mkdir } from 'node:fs/promises';

// QA: buka modal Ubah pada Tugas guru, cek nilai prefill, ubah deadline, simpan, lalu verifikasi.
// node <skill>/browser.mjs http://localhost:3000/login --script ./qa-edit-tugas.mjs
const BASE = 'http://localhost:3000';

async function login(page, email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  const intro = page.getByRole('button', { name: 'Masuk' }).first();
  await intro.click();
  await page.locator('input[type="password"]').first().waitFor({ timeout: 15000 });
  await page.locator('.login-panel input').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.waitForURL(BASE + '/', { timeout: 30000 }).catch(() => {});
  await page.locator('h1').first().waitFor({ timeout: 30000 }).catch(() => {});
}

export default async function run(page) {
  await mkdir('screenshots/qa', { recursive: true });
  const out = {};

  await login(page, 'guru@gmail.com', 'guru123');
  out.loggedInAs = page.url();

  await page.goto(`${BASE}/guru/tugas`, { waitUntil: 'domcontentloaded' });
  await page.locator('.table tbody tr').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(800);

  const ubah = page.getByRole('button', { name: /Ubah/ }).first();
  await ubah.click();
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(400);

  out.prefill = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    const dt = document.querySelector('.modal-card input[type="datetime-local"]');
    return {
      selectedClasses: sel ? Array.from(sel.selectedOptions).map(o => o.textContent) : null,
      optionCount: sel ? sel.options.length : 0,
      dueDateValue: dt ? dt.value : null,
      dueDateType: dt ? dt.type : null,
    };
  });
  await page.screenshot({ path: 'screenshots/qa/qa-guru-tugas-edit-form.png' });

  // ubah deadline lalu simpan
  await page.locator('.modal-card input[type="datetime-local"]').fill('2027-01-15T09:30');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await page.waitForTimeout(2500);
  out.afterSave = await page.evaluate(() => ({
    alert: document.querySelector('.alert')?.textContent ?? null,
    modalOpen: !!document.querySelector('.modal-card'),
    firstRow: document.querySelector('.table tbody tr')?.innerText.replace(/\s+/g, ' '),
  }));
  await page.screenshot({ path: 'screenshots/qa/qa-guru-tugas-after-edit.png' });

  // buka lagi untuk memastikan nilai tersimpan dan prefill benar
  await page.getByRole('button', { name: /Ubah/ }).first().click();
  await page.waitForSelector('.modal-card');
  await page.waitForTimeout(500);
  out.reopened = await page.evaluate(() => {
    const sel = document.querySelector('.modal-card select.multiselect');
    const dt = document.querySelector('.modal-card input[type="datetime-local"]');
    return {
      selectedClasses: sel ? Array.from(sel.selectedOptions).map(o => o.textContent) : null,
      dueDateValue: dt ? dt.value : null,
    };
  });
  await page.getByRole('button', { name: 'Batal' }).click();

  return out;
}
