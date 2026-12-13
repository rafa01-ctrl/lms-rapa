const BASE = 'http://localhost:3000';
export default async function run(page) {
  const out = {};
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Masuk' }).first().click();
  await page.locator('input[type="password"]').first().waitFor({ timeout: 20000 });
  await page.locator('.login-panel input').first().fill('kepsek@gmail.com');
  await page.locator('input[type="password"]').first().fill('kepsek123');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.waitForTimeout(3000);
  out.api = await page.evaluate(async () => {
    const res = {};
    for (const p of ['/api/classes', '/api/subjects', '/api/announcements']) {
      const r = await fetch(p);
      let b; try { b = await r.json(); } catch { b = null; }
      res[p] = { status: r.status, err: b?.error, n: Array.isArray(b) ? b.length : undefined };
    }
    return res;
  });
  return out;
}
