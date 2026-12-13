import { connectDB } from '@/lib/db';
import Announcement from '@/models/Announcement';
import { requireRole } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { PENERBIT, LABEL_STATUS } from '@/lib/announcements';

/**
 * Alur pengumuman:
 *  - kepsek/kurikulum membuat pengumuman -> status "menunggu", targetRoles ["guru"].
 *  - guru menerima, lalu meneruskan -> status "diteruskan", targetRoles ["siswa"].
 *  - siswa hanya melihat pengumuman yang sudah diteruskan untuk kelasnya.
 */
const ROLES = ['admin', 'guru', 'kurikulum', 'kepsek', 'siswa'];

export async function GET() {
  try {
    const s = await requireRole(['admin', 'guru', 'kepsek', 'kurikulum', 'siswa']);
    await connectDB();

    const q: any = {};
    if (s.role === 'siswa') {
      // Siswa hanya menerima pengumuman yang sudah diteruskan guru untuk kelasnya.
      q.status = 'diteruskan';
      q.targetRoles = 'siswa';
      q.$or = [{ classIds: { $size: 0 } }, { classIds: s.classId }];
    } else if (s.role === 'guru') {
      // Kotak masuk guru: semua pengumuman kepsek/kurikulum yang belum selesai diteruskan
      // (masih menunggu) + riwayat pengumuman yang diteruskan guru ini.
      q.$or = [
        { status: 'menunggu' },
        { status: 'diteruskan', diteruskanBy: s.id },
      ];
    }

    const list = await Announcement.find(q)
      .populate('authorId', 'name role')
      .populate('classIds', 'name')
      .populate('diteruskanBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return ok(list.map((a: any) => ({ ...a, statusLabel: LABEL_STATUS[a.status] ?? a.status })));
  } catch {
    return fail('Tidak diizinkan', 403);
  }
}

export async function POST(req: Request) {
  try {
    const s = await requireRole(['kepsek', 'kurikulum', 'admin', 'guru']);
    await connectDB();
    const b = await req.json();
    if (!b.title || !b.content) return fail('Judul dan isi wajib diisi');

    const classIds = Array.isArray(b.classIds) ? b.classIds.filter(Boolean) : (b.classIds ? [b.classIds] : []);
    const penerbit = PENERBIT.includes(s.role) || s.role === 'admin';
    const targetRoles = penerbit
      ? ['guru']
      : [...new Set(['siswa', ...String(b.targetRoles ?? '').split(',').map((r: string) => r.trim()).filter((r: string) => ROLES.includes(r))])];

    const doc = await Announcement.create({
      title: b.title,
      content: b.content,
      category: b.category || 'info',
      targetRoles,
      classIds,
      authorId: s.id,
      status: penerbit ? 'menunggu' : 'diteruskan',
      diteruskanBy: penerbit ? undefined : s.id,
      diteruskanAt: penerbit ? undefined : new Date(),
    });
    return ok(await doc.populate('classIds', 'name'), 201);
  } catch {
    return fail('Gagal membuat pengumuman', 500);
  }
}
