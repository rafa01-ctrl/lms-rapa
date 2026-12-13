import User from '@/models/User';
import Class from '@/models/Class';
import Subject from '@/models/Subject';

/** Role yang boleh menerbitkan pengumuman; alurnya masuk ke guru dulu. */
export const PENERBIT = ['kepsek', 'kurikulum'];

export const LABEL_STATUS: Record<string, string> = {
  menunggu: 'Menunggu diteruskan guru',
  diteruskan: 'Diteruskan ke siswa',
};

/** Kelas yang dipegang guru: sebagai wali kelas + kelas dari mapel yang diampu. */
export async function classIdsOfGuru(guruId: string): Promise<string[]> {
  const [sebagaiWali, mapel] = await Promise.all([
    Class.find({ homeroomTeacherId: guruId }).select('_id').lean(),
    Subject.find({ teacherIds: guruId }).select('classIds').lean(),
  ]);
  const ids = new Set<string>(sebagaiWali.map((k: any) => String(k._id)));
  for (const s of mapel as any[]) {
    const kls = s.classIds ?? [];
    for (const k of kls) ids.add(String(k && typeof k === 'object' ? (k._id ?? '') : k));
  }
  return [...ids];
}

/** ObjectId bersih (string / {_id} / dokumen populate) -> string. */
export function idOf(v: any): string {
  if (!v) return '';
  if (typeof v === 'object') return String(v._id ?? v.id ?? '');
  return String(v);
}

/** Bolehkah guru ini menangani pengumuman untuk kelas-kelas tersebut? */
export async function guruMenanganiKelas(guruId: string, classIds: string[]): Promise<boolean> {
  if (!classIds.length) return true; // tanpa kelas = untuk semua kelas
  const milik = await classIdsOfGuru(guruId);
  // Apabila guru belum ditautkan ke kelas sama sekali, jangan blokir alurnya.
  if (!milik.length) return true;
  return classIds.some(k => milik.includes(k));
}

/** Apakah pengumuman berasal dari Kepala Sekolah / Kurikulum (berdasarkan role penulis). */
export async function asalPenerbit(authorId: unknown): Promise<boolean> {
  const penulis = await User.findById(authorId).select('role').lean() as any;
  return !!penulis && PENERBIT.includes(penulis.role);
}
