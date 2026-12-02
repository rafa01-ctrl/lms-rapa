"use client";
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function Login() {
  const [step, setStep] = useState<'intro' | 'login'>('intro');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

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
    <div className="login-split">
      <div className="login-card">
      {/* Panel foto: hanya tampil di layar lebar */}
      <aside className="login-side">
        <div className="login-side-brand">
          <span className="login-side-logo">CN</span>
          <span>SMK Citra Negara</span>
        </div>
        <div className="login-side-body">
          <p className="login-side-title">Sistem pembelajaran internal sekolah.</p>
          <p className="login-side-text">
            Materi, tugas, quiz, dan penilaian dikelola dalam satu tempat —
            sesuai peran masing-masing pengguna.
          </p>
        </div>
        <p className="login-side-foot">© {new Date().getFullYear()} SMK Citra Negara</p>
      </aside>

      {/* Panel form */}
      <main className="login-main">
        <div className="login-panel">
          {step === 'intro' ? (
            <>
              <p className="login-hello">Halo, selamat datang!</p>
              <h1>LMS Citra Negara</h1>
              <p className="login-lead">
                Setiap akun otomatis diarahkan ke halaman sesuai perannya —
                siswa, guru, kurikulum, kepala sekolah, atau admin.
              </p>
              <button
                type="button"
                className="btn btn-primary login-submit"
                onClick={() => { setStep('login'); setError(''); }}
              >
                Masuk
              </button>
              <p className="login-note">
                Gunakan email dan password yang diberikan sekolah.
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                className="login-back"
                onClick={() => { setStep('intro'); setError(''); }}
              >
                <ArrowLeft size={15} /> Kembali
              </button>

              <p className="login-hello">Halo, selamat datang!</p>
              <h1>Masuk</h1>
              <p className="login-lead">Masukkan akun yang diberikan oleh sekolah.</p>

              {error && <div className="alert mb">{error}</div>}

              <form className="form" onSubmit={submit}>
                <div>
                  <label className="label">Email</label>
                  <input
                    className="input"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="nama@citra.sch.id"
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
                <button className="btn btn-primary login-submit" disabled={loading}>
                  {loading ? 'Memproses…' : 'Masuk'}
                </button>
              </form>

              <p className="login-note">
                Belum punya akun? Hubungi admin sekolah.
              </p>
            </>
          )}
        </div>
      </main>
      </div>
    </div>
  );
}
