import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { comparePassword, hashPassword, getSession } from '@/lib/auth';
import { fail, ok, handler } from '@/lib/api';

/**
 * PATCH /api/auth/password
 * Setiap role (admin, guru, siswa, kurikulum, kepsek) dapat mengubah
 * password akunnya sendiri. Wajib memasukkan password lama sebagai verifikasi.
 */
export async function PATCH(req: Request) {
  return handler(async () => {
    const session = await getSession();
    if (!session) return fail('Silakan login terlebih dahulu', 401);
    const b = await req.json();
    if (!b.passwordLama || !b.passwordBaru) return fail('Password lama dan password baru wajib diisi');
    if (String(b.passwordBaru).length < 6) return fail('Password baru minimal 6 karakter');
    if (b.passwordBaru === b.passwordLama) return fail('Password baru harus berbeda dari password lama');

    await connectDB();
    const user = await User.findById(session.id);
    if (!user) return fail('User tidak ditemukan', 404);

    const cocok = await comparePassword(b.passwordLama, user.password);
    if (!cocok) return fail('Password lama tidak sesuai', 403);

    user.password = await hashPassword(b.passwordBaru);
    await user.save();
    return ok({ message: 'Password berhasil diperbarui' });
  }, 'Gagal mengubah password');
}
