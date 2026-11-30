"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';

type QuizResult = {
  _id: string;
  quizTitle: string;
  quizType: string;
  studentName: string;
  studentEmail: string;
  score: number;
  submittedAt: string;
};

export default function Page() {
  const [results, setResults] = useState<QuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadResults() {
      try {
        const response = await fetch('/api/quizzes/attempts');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal memuat hasil quiz.');
        if (active) setResults(data);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Gagal memuat hasil quiz.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadResults();
    return () => { active = false; };
  }, []);

  return (
    <>
      <div className="between mb">
        <div>
          <h1 className="page-title">Hasil Quiz & Ujian</h1>
          <p className="muted">Skor terakhir siswa untuk quiz dan ujian yang Anda buat.</p>
        </div>
        <Link href="/guru/quiz" className="btn btn-ghost">Kembali ke Quiz</Link>
      </div>

      {error && <div className="alert mb">{error}</div>}
      {loading ? (
        <div className="card empty">Memuat hasil quiz...</div>
      ) : results.length ? (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nama Siswa</th>
                <th>Quiz / Ujian</th>
                <th>Tipe</th>
                <th>Skor Terakhir</th>
                <th>Waktu Pengumpulan</th>
              </tr>
            </thead>
            <tbody>
              {results.map(result => (
                <tr key={result._id}>
                  <td>
                    <strong>{result.studentName}</strong>
                    {result.studentEmail && <div className="muted">{result.studentEmail}</div>}
                  </td>
                  <td>{result.quizTitle}</td>
                  <td>{result.quizType === 'ujian' ? 'Ujian' : 'Quiz'}</td>
                  <td><strong>{result.score}/100</strong></td>
                  <td>{new Date(result.submittedAt).toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card empty">Belum ada jawaban yang dikirim siswa.</div>
      )}
    </>
  );
}
