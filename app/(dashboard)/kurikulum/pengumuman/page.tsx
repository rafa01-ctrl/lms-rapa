"use client";
import DataPage from '@/components/DataPage';
import { useOptions } from '@/components/useOptions';

/**
 * Kurikulum menerbitkan pengumuman akademik.
 * Pengumuman masuk dulu ke guru (menunggu diteruskan), lalu guru meneruskan ke siswa.
 */
export default function Page() {
  const kelas = useOptions('/api/classes');

  return (
    <DataPage
      title="Pengumuman Kurikulum"
      description="Informasi kurikulum. Setelah dibuat, pengumuman masuk ke guru dulu untuk diteruskan ke siswa."
      endpoint="/api/announcements"
      canCreate canEdit canDelete
      createLabel="Buat Pengumuman"
      idKey="title"
      searchPlaceholder="Cari pengumuman berdasarkan judul atau isi..."
      fields={[
        { name: 'title', label: 'Judul', required: true },
        { name: 'content', label: 'Isi pengumuman', type: 'textarea', required: true },
        { name: 'classIds', label: 'Kelas tujuan (kosongkan = semua kelas)', type: 'multiselect', options: kelas },
      ]}
      columns={[
        { key: 'title', label: 'Judul' },
        { key: 'content', label: 'Isi' },
        { key: 'classIds', label: 'Kelas' },
        { key: 'statusLabel', label: 'Status' },
        { key: 'diteruskanBy.name', label: 'Diteruskan oleh' },
      ]}
    />
  );
}
