"use client";

import { useEffect, useState } from 'react';

export default function QuizStudent() {
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [answers, setAnswers] = useState<any>({});
  const [submissionStatus, setSubmissionStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/quizzes').then(r => r.json()).then(setQuizzes);
  }, []);

  async function submit(quiz: any) {
    const response = await fetch('/api/quizzes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quizId: quiz._id,
        answers: Object.keys(answers).map(key => answers[key]),
      }),
    });
    const data = await response.json();

    setSubmissionStatus(current => ({
      ...current,
      [quiz._id]: response.ok ? 'Jawaban berhasil dikirim.' : data.error || 'Gagal mengirim jawaban.',
    }));
  }

  return (
    <>
      <div className="between mb">
        <div>
          <h1 className="page-title">Quiz & Ujian Online</h1>
          <p className="muted">Kerjakan assessment yang diberikan guru.</p>
        </div>
      </div>
      {quizzes.map(quiz => (
        <div className="card mb" key={quiz._id}>
          <h3>{quiz.title}</h3>
          <p className="muted">{quiz.description || 'Tidak ada deskripsi.'} • {quiz.type}</p>
          {(quiz.questions || []).map((question: any, questionIndex: number) => (
            <div key={questionIndex} className="mt">
              <b>{questionIndex + 1}. {question.question}</b>
              {(question.options || []).map((option: string, optionIndex: number) => (
                <label key={optionIndex} className="flex" style={{ marginTop: 7 }}>
                  <input
                    type="radio"
                    name={`${quiz._id}-${questionIndex}`}
                    onChange={() => setAnswers({ ...answers, [questionIndex]: optionIndex })}
                  />
                  {option}
                </label>
              ))}
            </div>
          ))}
          <button className="btn btn-primary mt" onClick={() => submit(quiz)}>
            Kirim Jawaban
          </button>
          {submissionStatus[quiz._id] && (
            <span className="muted" role="status" style={{ marginLeft: 10 }}>
              {submissionStatus[quiz._id]}
            </span>
          )}
        </div>
      ))}
      {!quizzes.length && <div className="card empty">Belum ada quiz/ujian.</div>}
    </>
  );
}
