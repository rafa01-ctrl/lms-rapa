"use client";
import { useEffect, useState } from 'react';
import { Pencil, Trash2, Plus, X, Search, Send } from 'lucide-react';

export type Field = {
  name: string;
  label: string;
  type?: string;
  /** Wajib diisi saat create. */
  required?: boolean;
  /** Wajib diisi juga saat edit (default: false bila ada `requiredOnCreate`). */
  requiredOnEdit?: boolean;
  /** Wajib saat create, opsional saat edit — mis. password. */
  requiredOnCreate?: boolean;
  /** Kolom select atau textarea. */
  options?: { value: string; label: string }[];
  /**
   * Untuk field ber-opsi saat Tambah: sembunyikan opsi yang nilainya sudah ada di tabel.
   * `optionValue` dipakai sebagai kunci pembanding (default: nama field).
   */
  skipExisting?: boolean;
  optionValue?: string;
  /**
   * Izinkan isi manual untuk field ber-opsi (mis. mapel baru): tampilkan pilihan
   * "Tulis manual" yang mengganti select menjadi input teks biasa.
   */
  allowManual?: boolean;
  /** Placeholder input manual (default: label field). */
  manualPlaceholder?: string;
  /**
   * Field yang terisi otomatis dari pilihan `optionFill` (mis. `['code', 'description']`).
   * Input field-field ini disembunyikan dari form saat create/edit.
   */
  optionFillFor?: string[];
  /** Kolom ObjectId; nilai diambil dari list yang sudah dipopulate, mis. "classId.name". */
  fromRow?: string;
  /** Untuk field type="date": tampilkan sekaligus input jam (nilai dikirim sebagai ISO). */
  withTime?: boolean;
};

/** "2026-12-01T10:00:00.000Z" -> "2026-12-01" untuk <input type="date">. */
function toDateInput(v: any) {
  const d = new Date(v);
  if (isNaN(d.getTime())) return typeof v === 'string' ? v.slice(0, 10) : '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-01T10:00:00.000Z" -> nilai untuk <input type="datetime-local"> ("2026-12-01T17:00"). */
function toDateTimeInput(v: any) {
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Nilai <input type="date"|"datetime-local"> (waktu lokal) -> ISO string agar jamnya tersimpan. */
function fromDateInput(v: string) {
  if (!v) return v;
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toISOString();
}

type Props = {
  title: string;
  endpoint: string;
  description?: string;
  columns: { key: string; label: string }[];
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  createLabel?: string;
  fields?: Field[];
  defaults?: any;
  /** Kolom yang dipakai untuk menyebut nama target saat konfirmasi hapus. */
  idKey?: string;
  /** Placeholder khusus kotak pencarian, mis. "Cari siswa berdasarkan nama, NIS, atau email...". */
  searchPlaceholder?: string;
  /** Nilai awal untuk pilihan kolom pencarian. */
  defaultSearchColumn?: string;
  /** Query tambahan yang ditempel di endpoint, mis. "role=siswa" supaya tabel hanya menampilkan role itu. */
  fixedQuery?: string;
  /**
   * Isi sebagian field otomatis saat user memilih salah satu opsi di field ber-opsi.
   * Contoh: di halaman pelajaran, pilih mapel dari daftar -> nama, kode, deskripsi ikut terisi.
   */
  optionFill?: (field: string, optionValue: string) => Record<string, any>;
  /**
   * Field yang terisi otomatis dari pilihan `optionFill` (mis. `['code', 'description']`).
   * Input field-field ini disembunyikan dari form saat create/edit, lalu muncul
   * lagi ketika user beralih ke mode tulis manual pada field ber-opsi.
   */
  optionFillFor?: string[];
  /** Field ber-opsi yang menjadi sumber pengisian otomatis (default: field milik `optionFillFor` pertama). */
  optionFillSource?: string;
  /**
   * Tombol aksi tambahan per baris, mis. "Teruskan" pada pengumuman.
   * `disabled` mengembalikan alasan dinonaktifkan (string) atau true, atau falsy bila aktif.
   */
  rowActions?: {
    label: string;
    /** URL tujuan PATCH. Boleh memakai {id} sebagai placeholder. */
    href: string;
    disabled?: (row: any) => string | boolean;
    confirmText?: (row: any) => React.ReactNode;
  };
};

export default function DataPage({
  title, endpoint, description, columns,
  canCreate = false, canEdit = false, canDelete = false,
  createLabel = 'Tambah', fields = [], defaults = {}, idKey = 'name',
  searchPlaceholder, defaultSearchColumn = '', fixedQuery = '', rowActions, optionFill, optionFillFor, optionFillSource,
}: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modal, setModal] = useState<null | 'create' | 'edit'>(null);
  const [editingId, setEditingId] = useState<string>('');
  const [form, setForm] = useState<any>(defaults);
  /** Field ber-opsi yang sedang diisi manual (nilai mentah), mis. nama mapel baru. */
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [searchCol, setSearchCol] = useState(defaultSearchColumn);
  const [confirm, setConfirm] = useState<any>(null);
  const [confirmAction, setConfirmAction] = useState<any>(null);
  /**
   * Daftar opsi untuk field ber-opsi. Opsi yang nilainya sudah ada di tabel boleh
   * disembunyikan saat create (skipExisting).
   */
  function fieldOptions(f: Field) {
    const opts = f.options ?? [];
    if (modal !== 'create' || !f.skipExisting) return opts;
    const key = f.optionValue ?? f.name;
    const used = new Set(rows.map(r => String(r[key] ?? '').toLowerCase()));
    return opts.filter(o => !used.has(String(o.value).toLowerCase()));
  }

  /**
   * Isi field form saat sebuah opsi dipilih pada field ber-opsi.
   * Isian pada `name` (jika ada) sudah ditangani pemanggil, jadi yang dikembalikan
   * hanya field-field lain.
   */
  function pickFill(fieldName: string, value: string) {
    if (!value || !optionFill) return null;
    const filled = optionFill(fieldName, value);
    return Object.keys(filled).length ? filled : null;
  }

  /** Jalankan aksi tambahan (mis. meneruskan pengumuman) lalu muat ulang tabel. */
  async function runRowAction() {
    if (!confirmAction) return;
    setBusy(true);
    try {
      const { row } = confirmAction;
      const href = rowActions!.href.replace('{id}', String(row._id));
      const r = await fetch(href, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const d = await r.json();
      if (!r.ok) {
        setMsg({ text: d.error || 'Gagal menjalankan aksi', ok: false });
        setBusy(false); setConfirmAction(null); return;
      }
      setConfirmAction(null);
      setMsg({ text: `${rowActions!.label} berhasil`, ok: true });
      await load();
    } catch {
      setMsg({ text: 'Terjadi kesalahan jaringan', ok: false });
    } finally {
      setBusy(false);
    }
  }

  async function load() {
    try {
      const url = fixedQuery ? `${endpoint}${endpoint.includes('?') ? '&' : '?'}${fixedQuery}` : endpoint;
      const r = await fetch(url);
      const d = await r.json();
      if (!r.ok) { setLoadError(d.error || 'Gagal memuat data'); setLoading(false); return; }
      setLoadError('');
      setRows(Array.isArray(d) ? d : []);
    } catch {
      setLoadError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [endpoint]);

  function openCreate() {
    setEditingId('');
    setForm({ ...defaults });
    setManual({});
    setMsg(null);
    setModal('create');
  }

  /** Field yang sedang diisi lewat pilihan (mis. mengisi nama/kode/deskripsi dari katalog). */
  function isFilledByPick(f: Field) {
    if (!optionFill || !optionFillFor?.includes(f.name)) return false;
    // Sembunyikan hanya saat field sumbernya belum dalam mode tulis manual.
    const source = optionFillSource ?? fields.find(x => x.allowManual)?.['name'] ?? 'name';
    return !manual[source];
  }



  /** Isi form dari baris yang dipilih agar user hanya mengubah yang perlu. */
  function openEdit(row: any) {
    setEditingId(String(row._id));
    const seed: any = { ...defaults };
    for (const f of fields) {
      const raw = f.fromRow ? f.fromRow.split('.').reduce((a, k) => a?.[k], row) : row[f.name];
      // Hasil populate Mongoose bisa berupa objek dokumen ({_id, name}) atau plain object.
      // Ambil _id-nya supaya select/multiselect tetap mencocokkan opsi yang benar.
      const rawId = raw && typeof raw === 'object' && !Array.isArray(raw) && raw._id !== undefined
        ? String(raw._id)
        : (raw && typeof raw === 'object' && !Array.isArray(raw) && raw.id !== undefined ? String(raw.id) : '');
      if (f.type === 'multiselect' || Array.isArray(raw)) {
        // Multiselect butuh array _id; kolom array lain diedit sebagai teks dipisah koma.
        const ids = Array.isArray(raw)
          ? raw.map((x: any) => String(x && typeof x === 'object' ? (x._id ?? x.value ?? '') : x)).filter(Boolean)
          : [];
        seed[f.name] = f.type === 'multiselect' ? ids : ids.join(', ');
      } else if (f.type === 'date' || f.type === 'datetime-local') {
        // <input type="date"> hanya menerima "YYYY-MM-DD"; ISO penuh membuat kolom tampak kosong.
        seed[f.name] = f.withTime || f.type === 'datetime-local' ? toDateTimeInput(raw) : toDateInput(raw);
      } else if (f.fromRow || (raw && typeof raw === 'object')) {
        seed[f.name] = rawId;
      } else if (f.name === 'password') {
        seed[f.name] = '';
      } else {
        seed[f.name] = row[f.name] ?? '';
      }
    }
    setForm(seed);
    setManual({});
    setMsg(null);
    setModal('edit');
  }

  function closeModal() { setModal(null); setMsg(null); setBusy(false); }

  async function submit(e: any) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);

    const missing = fields.find(f => {
      const wajib = modal === 'edit'
        ? (f.requiredOnEdit ?? f.required)
        : (f.required || f.requiredOnCreate);
      return wajib && !form[f.name];
    });
    if (missing) {
      setMsg({ text: `${missing.label} wajib diisi`, ok: false });
      setBusy(false);
      return;
    }

    try {
      const isEdit = modal === 'edit';
      const url = isEdit ? `${endpoint}/${editingId}` : endpoint;
      // Ubah nilai input tanggal/jam lokal menjadi ISO supaya tersimpan utuh di server.
      const payload: any = { ...form };
      for (const f of fields) {
        if ((f.type === 'date' || f.type === 'datetime-local') && typeof payload[f.name] === 'string') {
          payload[f.name] = fromDateInput(payload[f.name]);
        }
      }
      const r = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (!r.ok) { setMsg({ text: d.error || 'Gagal menyimpan', ok: false }); setBusy(false); return; }
      closeModal();
      setMsg({ text: isEdit ? 'Perubahan tersimpan' : 'Data berhasil ditambahkan', ok: true });
      await load();
    } catch {
      setMsg({ text: 'Terjadi kesalahan jaringan', ok: false });
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    setBusy(true);
    try {
      const r = await fetch(`${endpoint}/${confirm._id}`, { method: 'DELETE' });
      const d = await r.json();
      if (!r.ok) {
        setMsg({ text: d.error || 'Gagal menghapus', ok: false });
        setBusy(false); setConfirm(null); return;
      }
      setConfirm(null);
      setMsg({ text: 'Data berhasil dihapus', ok: true });
      await load();
    } catch {
      setMsg({ text: 'Terjadi kesalahan jaringan', ok: false });
    } finally {
      setBusy(false);
    }
  }

  function val(row: any, key: string) {
    const v = key.split('.').reduce((a, k) => a?.[k], row);
    if (Array.isArray(v)) return v.map((x: any) => (x && typeof x === 'object' ? (x.name ?? x._id) : x)).join(', ');
    if (v && typeof v === 'object') return String(v.name ?? v._id ?? '—');
    // Stempel waktu (mis. deadline tugas) ditampilkan dalam format lokal yang enak dibaca.
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
      const d = new Date(v);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      }
    }
    return v === undefined || v === null || v === '' ? '—' : String(v);
  }

  const term = search.trim().toLowerCase();
  const shown = term
    ? rows.filter(r => (searchCol
        ? val(r, searchCol).toLowerCase().includes(term)
        : columns.some(c => val(r, c.key).toLowerCase().includes(term))))
    : rows;

  const hasActions = canEdit || canDelete || !!rowActions;

  return (
    <>
      <div className="between mb">
        <div>
          <h1 className="page-title">{title}</h1>
          {description && <p className="muted">{description}</p>}
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> {createLabel}
          </button>
        )}
      </div>

      {msg && <div className={`alert ${msg.ok ? 'alert-blue' : ''} mb`}>{msg.text}</div>}
      {loadError && <div className="alert mb">{loadError}</div>}

      {rows.length > 0 && (
        <div className="search-panel mb">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder={searchPlaceholder ?? `Cari di ${title.toLowerCase()}...`}
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Cari data"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
                title="Bersihkan pencarian"
                aria-label="Bersihkan pencarian"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {columns.length > 1 && (
            <div className="search-filters">
              <select
                className="select"
                value={searchCol}
                onChange={e => setSearchCol(e.target.value)}
                aria-label="Kolom yang dicari"
              >
                <option value="">Semua kolom</option>
                {columns.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>
          )}

          <div className="muted search-info">
            {term
              ? <>{shown.length} dari {rows.length} data cocok</>
              : <>{rows.length} data</>}
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="card modal-card" onClick={e => e.stopPropagation()}>
            <div className="between mb">
              <h2 className="card-title">{modal === 'create' ? createLabel : 'Ubah Data'}</h2>
              <button type="button" className="btn btn-ghost" onClick={closeModal} aria-label="Tutup">
                <X size={16} />
              </button>
            </div>
            <form className="form" onSubmit={submit}>
              {fields.map(f => {
                const wajib = modal === 'edit'
                  ? (f.requiredOnEdit ?? f.required)
                  : (f.required || f.requiredOnCreate);
                // Field yang terisi otomatis dari pilihan tidak perlu ditampilkan.
                if (isFilledByPick(f)) return null;
                return (
                <div key={f.name}>
                  <label className="label">
                    {f.label}
                    {wajib && <span style={{ color: '#b91c1c' }}> *</span>}
                  </label>
                  {f.type === 'multiselect' && f.options ? (
                    <>
                      <select
                        className="select multiselect"
                        multiple
                        value={Array.isArray(form[f.name]) ? form[f.name] : []}
                        onChange={e => {
                          const picked = Array.from(e.target.selectedOptions).map(o => o.value);
                          setForm({ ...form, [f.name]: picked });
                        }}
                      >
                        {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      <small className="muted">Tekan Ctrl untuk memilih lebih dari satu. ({Array.isArray(form[f.name]) ? form[f.name].length : 0} dipilih)</small>
                    </>
                  ) : f.options && f.allowManual && manual[f.name] ? (
                    <div className="flex">
                      <input
                        className="input"
                        value={form[f.name] ?? ''}
                        placeholder={f.manualPlaceholder ?? f.label}
                        onChange={e => setForm({ ...form, [f.name]: e.target.value })}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setManual(m => ({ ...m, [f.name]: false }));
                          setForm({ ...form, [f.name]: '' });
                        }}
                      >
                        Pilih dari daftar
                      </button>
                    </div>
                  ) : f.options ? (
                    <>
                      <select
                        className="select"
                        value={form[f.name] ?? ''}
                        onChange={e => {
                          if (e.target.value === '__manual__') {
                            setManual(m => ({ ...m, [f.name]: true }));
                            // Kosongkan isian otomatis sebelumnya supaya user bebas menulis manual.
                            const reset: any = { [f.name]: '' };
                            for (const k of optionFillFor ?? []) reset[k] = '';
                            setForm({ ...form, ...reset });
                            return;
                          }
                          setForm({
                            ...form,
                            [f.name]: e.target.value,
                            ...(pickFill(f.name, e.target.value) ?? null),
                          });
                        }}
                      >
                        <option value="">-- pilih --</option>
                        {fieldOptions(f).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        {f.allowManual && <option value="__manual__">+ Tulis manual...</option>}
                      </select>
                    </>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      className="textarea"
                      rows={4}
                      value={form[f.name] ?? ''}
                      onChange={e => setForm({ ...form, [f.name]: e.target.value })}
                    />
                  ) : f.type === 'date' && f.withTime ? (
                    <input
                      className="input"
                      type="datetime-local"
                      value={form[f.name] ?? ''}
                      onChange={e => setForm({ ...form, [f.name]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="input"
                      type={f.type || 'text'}
                      value={form[f.name] ?? ''}
                      onChange={e => setForm({ ...form, [f.name]: e.target.value })}
                    />
                  )}
                  {f.name === 'password' && modal === 'edit' && (
                    <small className="muted">Kosongkan bila tidak ingin mengganti password.</small>
                  )}
                </div>
                );
              })}
              {msg && !msg.ok && <small style={{ color: '#b91c1c' }}>{msg.text}</small>}
              <div className="actions">
                <button className="btn btn-primary" disabled={busy}>{busy ? 'Memproses...' : 'Simpan'}</button>
                <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={busy}>Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirm && (
        <div className="modal-backdrop" onClick={() => setConfirm(null)}>
          <div className="card modal-card narrow" onClick={e => e.stopPropagation()}>
            <h2 className="card-title mb">Hapus Data</h2>
            <p className="muted">
              Yakin ingin menghapus <b>{val(confirm, idKey)}</b>? Tindakan ini tidak bisa dibatalkan.
            </p>
            <div className="actions mt">
              <button className="btn btn-danger" onClick={remove} disabled={busy}>
                {busy ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
              <button className="btn btn-ghost" onClick={() => setConfirm(null)} disabled={busy}>Batal</button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="modal-backdrop" onClick={() => setConfirmAction(null)}>
          <div className="card modal-card narrow" onClick={e => e.stopPropagation()}>
            <h2 className="card-title mb">{rowActions!.label}</h2>
            <p className="muted">
              {rowActions!.confirmText?.(confirmAction.row)
                ?? <>Yakin ingin {rowActions!.label.toLowerCase()} <b>{val(confirmAction.row, idKey)}</b>?</>}
            </p>
            <div className="actions mt">
              <button className="btn btn-primary" onClick={runRowAction} disabled={busy}>
                {busy ? 'Memproses...' : rowActions!.label}
              </button>
              <button className="btn btn-ghost" onClick={() => setConfirmAction(null)} disabled={busy}>Batal</button>
            </div>
          </div>
        </div>
      )}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              {columns.map(c => <th key={c.key}>{c.label}</th>)}
              {hasActions && <th className="col-aksi">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, i) => (
              <tr key={row._id || i}>
                {columns.map(c => <td key={c.key}>{val(row, c.key)}</td>)}
                {hasActions && (
                  <td className="col-aksi">
                    <div className="row-actions">
                      {rowActions && (() => {
                        const alasan = rowActions.disabled?.(row);
                        return (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmAction({ row })}
                            disabled={!!alasan}
                            title={typeof alasan === 'string' ? alasan : rowActions.label}
                          >
                            <Send size={14} /> <span className="aksi-label">{rowActions.label}</span>
                          </button>
                        );
                      })()}
                      {canEdit && (
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)} title="Ubah">
                          <Pencil size={14} /> <span className="aksi-label">Ubah</span>
                        </button>
                      )}
                      {canDelete && (
                        <button className="btn btn-danger btn-sm" onClick={() => setConfirm(row)} title="Hapus">
                          <Trash2 size={14} /> <span className="aksi-label">Hapus</span>
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <div className="empty">Memuat data...</div>}
        {!loading && !shown.length && (
          <div className="empty">{term ? 'Tidak ada data yang cocok dengan pencarian.' : 'Belum ada data.'}</div>
        )}
      </div>
    </>
  );
}
