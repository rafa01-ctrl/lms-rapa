import { connectDB } from '@/lib/db';
import { handler, ok } from '@/lib/api';
import { requireRole } from '@/lib/auth';
import Quiz from '@/models/Quiz';
import QuizAttempt from '@/models/QuizAttempt';

export async function GET() {
  return handler(async () => {
    const session = await requireRole(['guru']);
    await connectDB();

    const quizzes = await Quiz.find({ teacherId: session.id }).select('_id').lean();
    if (!quizzes.length) return ok([]);

    const attempts = await QuizAttempt.find({
      quizId: { $in: quizzes.map(quiz => quiz._id) },
      submittedAt: { $ne: null },
    })
      .select('quizId studentId score submittedAt')
      .populate('quizId', 'title type')
      .populate('studentId', 'name email')
      .sort({ submittedAt: -1 })
      .lean();

    return ok(attempts.map((attempt: any) => ({
      _id: attempt._id,
      quizTitle: attempt.quizId?.title ?? 'Quiz dihapus',
      quizType: attempt.quizId?.type ?? '',
      studentName: attempt.studentId?.name ?? 'Siswa dihapus',
      studentEmail: attempt.studentId?.email ?? '',
      score: attempt.score,
      submittedAt: attempt.submittedAt,
    })));
  }, 'Gagal memuat hasil quiz');
}
