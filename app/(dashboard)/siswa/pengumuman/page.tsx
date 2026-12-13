import DataPage from '@/components/DataPage';

/** Siswa hanya melihat pengumuman yang sudah diteruskan guru. */
export default function Page() {
  return (
    <DataPage
      title="Pengumuman"
      description="Pengumuman yang sudah diteruskan guru untuk kelas Anda."
      endpoint="/api/announcements"
      searchPlaceholder="Cari pengumuman berdasarkan judul atau isi..."
      columns={[
        { key: 'title', label: 'Judul' },
        { key: 'content', label: 'Isi' },
        { key: 'authorId.name', label: 'Dari' },
        { key: 'diteruskanBy.name', label: 'Diteruskan oleh' },
      ]}
    />
  );
}
