export default async function run(page, ui) {
  const snap = await ui.snapshot();
  const masuk = snap.match(/@(e\d+) button "Masuk"/)?.[1];
  if (!masuk) return { error: 'tombol Masuk tidak ditemukan', snap };
  await ui.click(masuk);
  await page.waitForTimeout(600);
  await page.screenshot({ path: '.codegpt/downloads/login-form.png', fullPage: false });
  return { ok: true };
}
