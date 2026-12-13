"use client";
import DataPage from '@/components/DataPage';

/**
 * Kotak masuk pengumuman guru.
 * Pengumuman dari Kepala Sekolah / Kurikulum masuk ke sini dulu (status "menunggu"),
 * lalu guru meneruskan ke siswa lewat tombol "Teruskan".
 * Guru tidak membuat pengumuman baru — hanya kepsek dan kurikulum yang bisa.
 */
export default function Page() {
  return (
    <DataPage
      title="Pengumuman Guru"
      description="Pengumuman dari Kepala Sekolah dan Kurikulum masuk ke sini dulu. Teruskan ke siswa setelah dibaca."
      endpoint="/api/announcements"
      idKey="title"
      searchPlaceholder="Cari pengumuman berdasarkan judul atau isi..."
      columns={[
        { key: 'title', label: 'Judul' },
        { key: 'content', label: 'Isi' },
        { key: 'authorId.name', label: 'Dari' },
        { key: 'classIds', label: 'Kelas' },
        { key: 'statusLabel', label: 'Status' },
        { key: 'diteruskanBy.name', label: 'Diteruskan oleh' },
      ]}
      rowActions={{
        label: 'Teruskan',
        href: '/api/announcements/{id}?action=teruskan',
        // Sudah diteruskan / bukan pengumuman kepsek-kurikulum -> tombol mati.
        disabled: (row: any) =>
          row.status !== 'menunggu' ? 'Pengumuman ini sudah diteruskan ke siswa' : false,
        confirmText: (row: any) => (
          <>
            Teruskan pengumuman <b>{row.title}</b> ke siswa
            {row.classIds?.length ? ' kelas tujuan?' : ' (semua kelas)?'}
          </>
        ),
      }}
    />
  );
}
