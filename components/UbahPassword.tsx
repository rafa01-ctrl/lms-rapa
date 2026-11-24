"use client";
import { FormEvent, useState } from 'react';
import { KeyRound, Eye, EyeOff } from 'lucide-react';
import { ROLE_LABEL } from '@/lib/roles';
import type { Role } from '@/lib/auth';

/**
 * Halaman "Simpan / Ubah Password" — dipakai oleh SEMUA role
 * (admin, kepsek, kurikulum, guru, siswa) untuk mengelola password akunnya sendiri.
 */
export default function UbahPassword({ role }: { role: Role }) {
  const [passwordLama, setPasswordLama] = useState('');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [lihat, setLihat] = useState<'lama' | 'baru' | 'ulang' | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (passwordBaru !== konfirmasi) {
      setMsg({ text: 'Konfirmasi password baru tidak sama', ok: false });
      return;
    }
    setBusy(true);
    try {
      const r = await fetch('/api/auth/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwordLama, passwordBaru }),
      });
      const d = await r.json();
      if (!r.ok) {
        setMsg({ text: d.error || 'Gagal mengubah password', ok: false });
      } else {
        setMsg({ text: 'Password berhasil disimpan. Gunakan password baru saat login berikutnya.', ok: true });
        setPasswordLama(''); setPasswordBaru(''); setKonfirmasi('');
      }
    } catch {
      setMsg({ text: 'Terjadi kesalahan jaringan', ok: false });
    } finally {
      setBusy(false);
    }
  }

  const field = (
    label: string, value: string, onChange: (v: string) => void,
    kunci: 'lama' | 'baru' | 'ulang', placeholder: string, auto: string,
  ) => (
    <div>
      <label className="label">{label}</label>
      <div style={{ position: 'relative' }}>
        <input
          className="input"
          type={lihat === kunci ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={auto}
          required
          style={{ paddingRight: 40 }}
        />
        <button
          type="button"
          onClick={() => setLihat(lihat === kunci ? null : kunci)}
          aria-label={lihat === kunci ? 'Sembunyikan password' : 'Lihat password'}
          style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: 0,
          }}
        >
          {lihat === kunci ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="between mb">
        <div>
          <h1 className="page-title">Simpan Password</h1>
          <p className="muted">
            Kelola password akun {ROLE_LABEL[role]} Anda. Password lama wajib diisi sebagai verifikasi.
          </p>
        </div>
      </div>

      {msg && <div className={`alert ${msg.ok ? 'alert-blue' : ''} mb`}>{msg.text}</div>}

      <div className="grid grid-2">
        <div className="card">
          <div className="flex mb" style={{ gap: 10 }}>
            <span className="stat-icon tone-blue"><KeyRound size={19} /></span>
            <h2 className="card-title">Ganti Password</h2>
          </div>
          <form className="form" onSubmit={submit}>
            {field('Password Lama', passwordLama, setPasswordLama, 'lama', 'Masukkan password saat ini', 'current-password')}
            {field('Password Baru', passwordBaru, setPasswordBaru, 'baru', 'Minimal 6 karakter', 'new-password')}
            {field('Konfirmasi Password Baru', konfirmasi, setKonfirmasi, 'ulang', 'Ulangi password baru', 'new-password')}
            <small className="muted">Password minimal 6 karakter dan berbeda dari password lama.</small>
            <div className="actions">
              <button className="btn btn-primary" disabled={busy}>
                {busy ? 'Memproses...' : 'Simpan Password'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title mb">Tips Keamanan Password</h2>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 2, fontSize: 13 }}>
            <li>Gunakan minimal 8 karakter kombinasi huruf, angka, dan simbol.</li>
            <li>Jangan gunakan tanggal lahir, nama, atau NIS/NIP sebagai password.</li>
            <li>Jangan bagikan password kepada siapa pun, termasuk rekan kerja.</li>
            <li>Ganti password secara berkala, misalnya setiap 3 bulan.</li>
            <li>Setelah menyimpan, gunakan password baru saat login berikutnya.</li>
          </ul>
        </div>
      </div>
    </>
  );
}
