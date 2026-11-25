"use client";
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, ArrowLeft, Sparkles, MonitorPlay, ClipboardCheck, FileText } from 'lucide-react';

export default function Login() {
  const [step, setStep] = useState<'intro' | 'login'>('intro');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  /** Slide pembuka: penjelasan singkat LMS. Tampil sebelum form login. */
  function Intro() {
    return (
      <div className="intro-gate">
        <div className="intro-badge">
          <Sparkles size={13} /> Learning Management System
        </div>
        <div className="login-logo" style={{ margin: '0 auto 20px' }}>CN</div>
        <h1>LMS SMK Citra Negara</h1>
        <p className="muted" style={{ textAlign: 'center', maxWidth: 520, margin: '0 auto 28px', lineHeight: 1.7 }}>
          Satu platform untuk belajar mengajar: guru membagikan materi, memberi
          tugas dan quiz, lalu menilai siswa. Semua nilai terkumpul rapi dan bisa
          dimonitor kepala sekolah &amp; kurikulum dalam satu tempat.
        </p>

        <div className="intro-grid">
          <div className="intro-item" style={{ ['--aksen' as any]: '#0d9488' }}>
            <span className="intro-ico"><MonitorPlay size={18} /></span>
            <b>Materi &amp; Tugas</b>
            <span>Guru unggah materi per mapel, siswa membaca dan mengerjakan tugas/quiz langsung dari dashboard.</span>
          </div>
          <div className="intro-item" style={{ ['--aksen' as any]: '#b45309' }}>
            <span className="intro-ico"><ClipboardCheck size={18} /></span>
            <b>Penilaian</b>
            <span>Nilai terekam otomatis tiap pengumpulan. Guru tinggal mengoreksi dan mengecek progres per kelas.</span>
          </div>
          <div className="intro-item" style={{ ['--aksen' as any]: '#1d4ed8' }}>
            <span className="intro-ico"><FileText size={18} /></span>
            <b>Laporan</b>
            <span>Kurikulum dan kepala sekolah memantau rekap nilai tiap guru, kelas, dan mata pelajaran.</span>
          </div>
        </div>

        <button type="button" className="btn btn-primary intro-cta" onClick={() => { setStep('login'); setError(''); }}>
          Mulai <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
        </button>
        <p className="muted" style={{ fontSize: 11, textAlign: 'center', marginTop: 14 }}>
          Gunakan email dan password yang diberikan sekolah untuk masuk.
        </p>
      </div>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || 'Login gagal');
      setLoading(false);
      return;
    }
    // Router dashboard sudah menentukan halaman sesuai role akun
    // (siswa/guru/kepsek/kurikulum/admin), jadi tidak perlu pemilihan role.
    router.push('/');
    router.refresh();
  }

  return (
    <div className="login-page">
      <div className={step === 'intro' ? 'intro-gate intro-gate-shell' : 'login-card'}>
        {step === 'intro' ? (
          <Intro />
        ) : (
          <>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ marginBottom: 14 }}
              onClick={() => { setStep('intro'); setError(''); }}
            >
              <ArrowLeft size={14} /> Kembali
            </button>

            <div className="login-logo" style={{ display: 'inline-grid' }}>CN</div>
            <h1 style={{ marginBottom: 4 }}>Masuk ke akun Anda</h1>
            <p className="muted">
              Gunakan email dan password yang diberikan oleh sekolah. Sistem
              otomatis mengarahkan Anda ke dashboard sesuai peran akun.
            </p>

            {error && <div className="alert mb">{error}</div>}

            <form className="form" onSubmit={submit}>
              <div>
                <label className="label">Email</label>
                <input
                  className="input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="nama@sekolah.id"
                  autoComplete="username"
                />
              </div>
              <div>
                <label className="label">Password</label>
                <input
                  type="password"
                  className="input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
              <button className="btn btn-primary" disabled={loading}>
                <LogIn size={17} /> {loading ? 'Memproses...' : 'Masuk'}
              </button>
            </form>

            <div className="muted" style={{ fontSize: 11, marginTop: 16, textAlign: 'center' }}>
              Belum punya akun? Hubungi admin sekolah untuk mendapatkan akses.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
