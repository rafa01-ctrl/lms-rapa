"use client";
import { useEffect, useMemo, useState } from 'react';
import DataPage from '@/components/DataPage';
import { SUBJECT_CATALOG } from '@/lib/subjectCatalog';

type SubjectRow = { _id?: string; name?: string; code?: string; description?: string };

/**
 * Tambah Mapel punya dua cara:
 * - Pilih mapel dari daftar -> semua mapel yang ada di tabel (plus katalog standar)
 *   tampil sebagai pilihan; memilihnya mengisi nama, kode, dan deskripsi otomatis.
 * - Tulis manual -> isi nama, kode, dan deskripsi sendiri untuk mapel baru.
 */
export default function Page() {
  // Mapel yang sudah ada di tabel, supaya daftar pilihan memuat "semua yang ada di sini".
  const [mapelAda, setMapelAda] = useState<SubjectRow[]>([]);
  useEffect(() => {
    fetch('/api/subjects')
      .then(r => (r.ok ? r.json() : []))
      .then(list => setMapelAda(Array.isArray(list) ? list : []))
      .catch(() => setMapelAda([]));
  }, []);

  // Semua mapel: gabungan mapel di tabel + katalog standar (tanpa duplikat nama/kode).
  const semuaMapel = useMemo(() => {
    const out: { name: string; code: string; description: string }[] = [];
    const seen = new Set<string>();
    const add = (name?: string, code?: string, description?: string) => {
      if (!name) return;
      const key = name.trim().toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ name: name.trim(), code: (code ?? '').trim(), description: (description ?? '').trim() });
    };
    for (const s of mapelAda) add(s.name, s.code, s.description);
    for (const s of SUBJECT_CATALOG) add(s.name, s.code, s.description);
    return out.sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [mapelAda]);

  const opsiMapel = semuaMapel.map(s => ({
    value: s.name,
    label: s.code ? `${s.name} (${s.code})` : s.name,
  }));

  return (
    <DataPage
      title="Mata Pelajaran"
      description="Kelola daftar mata pelajaran beserta deskripsi dan guru pengampunya. Tambah mapel bisa dengan memilih dari daftar, atau tulis manual untuk mapel baru."
      endpoint="/api/subjects"
      canCreate canEdit canDelete
      createLabel="Tambah Mapel"
      idKey="name"
      fields={[
        {
          name: 'name',
          label: 'Nama mapel',
          required: true,
          options: opsiMapel,
          allowManual: true,
          manualPlaceholder: 'Tulis nama mapel baru',
        },
        { name: 'code', label: 'Kode', required: true },
        { name: 'description', label: 'Deskripsi', type: 'textarea' },
      ]}
      optionFillFor={['code', 'description']}
      optionFill={(_field, value) => {
        // value = nama mapel; cari di daftar -> isi nama, kode, dan deskripsi sekaligus.
        const s = semuaMapel.find(x => x.name === value);
        return s ? { name: s.name, code: s.code, description: s.description } : {};
      }}
      columns={[
        { key: 'name', label: 'Mata Pelajaran' },
        { key: 'code', label: 'Kode' },
        { key: 'description', label: 'Deskripsi' },
        { key: 'teacherIds', label: 'Guru Pengampu' },
      ]}
    />
  );
}
