import { connectDB } from '@/lib/db';
import Announcement from '@/models/Announcement';
import { requireRole } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { PENERBIT, asalPenerbit, classIdsOfGuru, idOf } from '@/lib/announcements';

const EDITABLE = ['title', 'content', 'targetRoles', 'classIds'] as const;
const ROLES = ['admin', 'guru', 'kurikulum', 'kepsek', 'siswa'];

type Ctx = { params: Promise<{ id: string }> };

/** Pengumuman hanya bisa diubah/dihapus oleh penerbitnya (kepsek/kurikulum) atau admin. */
async function mustBeAuthorOrAdmin(id: string) {
  const s = await requireRole(['admin', 'kepsek', 'kurikulum', 'guru']);
  await connectDB();
  const doc = await Announcement.findById(id);
  if (!doc) return { error: fail('Pengumuman tidak ditemukan', 404) as any };
  const boleh = s.role === 'admin' || PENERBIT.includes(s.role) && String(doc.authorId) === s.id;
  if (!boleh) {
    return { error: fail('Hanya Kepala Sekolah/Kurikulum pembuat pengumuman atau admin yang dapat mengubahnya', 403) as any };
  }
  return { doc, s };
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);

    // Guru meneruskan pengumuman kepsek/kurikulum ke siswa.
    if (searchParams.get('action') === 'teruskan') {
      const s = await requireRole(['guru', 'admin']);
      await connectDB();
      const doc = await Announcement.findById(id);
      if (!doc) return fail('Pengumuman tidak ditemukan', 404);
      // Bila sudah diteruskan, tetap balas sukses supaya UI tidak menampilkan "gagal".
      if (doc.status === 'diteruskan') {
        return ok(await doc.populate([
          { path: 'classIds', select: 'name' },
          { path: 'diteruskanBy', select: 'name' },
        ]));
      }
      if (!(await asalPenerbit(doc.authorId))) {
        return fail('Hanya pengumuman Kepala Sekolah atau Kurikulum yang dapat diteruskan', 403);
      }
      const kelas = (doc.classIds || []).map(idOf).filter(Boolean);
      doc.status = 'diteruskan';
      doc.diteruskanBy = s.id as any;
      doc.diteruskanAt = new Date();
      doc.targetRoles = ['siswa'];
      // Pengumuman terbuka (tanpa kelas): siswa guru ini saja yang menjadi kelas tujuan.
      if (!kelas.length && s.role === 'guru') {
        const kelasGuru = await classIdsOfGuru(s.id);
        if (kelasGuru.length) doc.classIds = kelasGuru as any;
      }
      await doc.save();
      return ok(await doc.populate([
        { path: 'classIds', select: 'name' },
        { path: 'diteruskanBy', select: 'name' },
      ]));
    }

    const b = await req.json();
    const res = await mustBeAuthorOrAdmin(id);
    if (res.error) return res.error;
    const doc = res.doc;

    const update: Record<string, unknown> = {};
    for (const k of EDITABLE) {
      if (b[k] === undefined) continue;
      // classIds adalah array ObjectId; jangan diratakan jadi null.
      update[k] = k === 'classIds'
        ? (Array.isArray(b[k]) ? b[k].filter(Boolean) : (b[k] === '' ? [] : [b[k]]))
        : (b[k] === '' ? null : b[k]);
    }

    // targetRoles disimpan sebagai array role; form mengirim teks dipisah koma.
    if (update.targetRoles !== undefined) {
      const list = (Array.isArray(b.targetRoles)
        ? b.targetRoles.map(String)
        : String(b.targetRoles ?? '').split(','))
        .map((r: string) => r.trim())
        .filter((r: string) => ROLES.includes(r));
      update.targetRoles = list;
    }

    if (!Object.keys(update).length) return fail('Tidak ada data yang diperbarui');

    Object.assign(doc, update);
    await doc.save();
    return ok(await doc.populate([
      { path: 'authorId', select: 'name' },
      { path: 'classIds', select: 'name' },
    ]));
  } catch {
    return fail('Gagal memperbarui pengumuman', 500);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const res = await mustBeAuthorOrAdmin(id);
    if (res.error) return res.error;
    await res.doc!.deleteOne();
    return ok({ deleted: id });
  } catch {
    return fail('Gagal menghapus pengumuman', 500);
  }
}
