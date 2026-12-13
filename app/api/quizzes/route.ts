import { connectDB } from '@/lib/db';
import Quiz from '@/models/Quiz';
import QuizAttempt from '@/models/QuizAttempt';
import { requireRole } from '@/lib/auth';
import { fail, ok } from '@/lib/api';

export async function GET() {
  try {
    const session = await requireRole(['admin', 'guru', 'kurikulum', 'kepsek', 'siswa']);
    await connectDB();
    const query: any = session.role === 'guru'
      ? { teacherId: session.id }
      : session.role === 'siswa' && session.classId
        ? { classIds: session.classId, published: true }
        : { published: true };
    const quizzes = await Quiz.find(query)
      .populate('teacherId', 'name')
      .populate('subjectId', 'name')
      .populate('classIds', 'name')
      .sort({ createdAt: -1 })
      .lean();

    if (session.role === 'siswa') {
      return ok(quizzes.map((quiz: any) => ({
        ...quiz,
        questions: quiz.questions?.map((question: any) => {
          const { answer, ...publicQuestion } = question;
          return publicQuestion;
        }),
      })));
    }

    return ok(quizzes);
  } catch {
    return fail('Tidak diizinkan', 403);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireRole(['guru']);
    await connectDB();
    return ok(await Quiz.create({ ...await req.json(), teacherId: session.id }), 201);
  } catch {
    return fail('Gagal membuat quiz', 500);
  }
}

export async function PUT(req: Request) {
  try {
    const session = await requireRole(['siswa']);
    await connectDB();
    const { quizId, answers } = await req.json();
    const quiz = await Quiz.findById(quizId).lean();
    if (!quiz) return fail('Quiz tidak ditemukan', 404);

    let total = 0;
    let max = 0;
    (quiz.questions || []).forEach((question: any, index: number) => {
      max += question.points || 10;
      if (answers?.[index] === question.answer) total += question.points || 10;
    });
    const score = max ? Math.round(total / max * 100) : 0;

    await QuizAttempt.findOneAndUpdate(
      { quizId, studentId: session.id },
      { quizId, studentId: session.id, answers, score, submittedAt: new Date() },
      { upsert: true, new: true },
    );
    return ok({ message: 'Jawaban berhasil dikirim.' });
  } catch {
    return fail('Gagal mengirim jawaban', 500);
  }
}
