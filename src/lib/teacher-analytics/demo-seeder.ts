import { prisma } from "@/lib/prisma";

interface SimulatedQuestionInput {
  orderIndex: number;
  partNumber: number;
  correctOption?: string | null;
  statementsJson?: string | null;
  shortAnswerValue?: number | null;
}

interface SimulatedStatement {
  key: string;
  isTrue: boolean;
}

type StudentLevel = "HIGH" | "MEDIUM" | "LOW";

const DEMO_STUDENT_PROFILES: Array<{ name: string; email: string; level: StudentLevel }> = [
  { name: "Trần Bảo Nam", email: "hs.baonam@gmail.com", level: "HIGH" },
  { name: "Nguyễn Thùy Dương", email: "hs.thuyduong@gmail.com", level: "HIGH" },
  { name: "Vũ Hoàng Long", email: "hs.hoanglong@gmail.com", level: "MEDIUM" },
  { name: "Đỗ Mai Anh", email: "hs.maianh@gmail.com", level: "MEDIUM" },
  { name: "Bùi Tuấn Kiệt", email: "hs.tuankiet@gmail.com", level: "LOW" },
  { name: "Phạm Thảo Vy", email: "hs.thaovy@gmail.com", level: "MEDIUM" },
  { name: "Lý Gia Hưng", email: "hs.giahung@gmail.com", level: "LOW" },
  { name: "Hoàng Ngọc Hân", email: "hs.ngochan@gmail.com", level: "HIGH" },
  { name: "Dương Minh Trí", email: "hs.minhtri@gmail.com", level: "MEDIUM" },
  { name: "Đinh Phương Linh", email: "hs.phuonglinh@gmail.com", level: "LOW" },
  { name: "Ngô Quang Hải", email: "hs.quanghai@gmail.com", level: "MEDIUM" },
  { name: "Trịnh Kim Ngân", email: "hs.kimngan@gmail.com", level: "HIGH" },
];

const PART2_PROGRESSIVE_SCORE: Record<number, number> = {
  1: 0.1,
  2: 0.25,
  3: 0.5,
  4: 1.0,
};

function isStatementCorrectForLevel(level: StudentLevel, isTrue: boolean): boolean {
  if (level === "HIGH") return Math.random() < 0.85;
  if (level === "MEDIUM") return isTrue ? Math.random() < 0.8 : Math.random() < 0.45;
  return isTrue ? Math.random() < 0.65 : Math.random() < 0.35;
}

function simulatePart2Question(
  statementsJson: string,
  level: StudentLevel
): { answers: Record<string, boolean>; score: number } {
  let stmts: SimulatedStatement[] = [];
  try {
    stmts = JSON.parse(statementsJson) as SimulatedStatement[];
  } catch {
    stmts = [];
  }

  const answers: Record<string, boolean> = {};
  let subsRight = 0;
  for (const st of stmts) {
    const isRight = isStatementCorrectForLevel(level, st.isTrue);
    answers[st.key] = isRight ? st.isTrue : !st.isTrue;
    if (isRight) subsRight++;
  }
  return { answers, score: PART2_PROGRESSIVE_SCORE[subsRight] ?? 0 };
}

function simulateAnswersForExam(
  questions: SimulatedQuestionInput[],
  level: StudentLevel
) {
  const p1Answers: Record<string, string> = {};
  const p2Answers: Record<string, Record<string, boolean>> = {};
  const p3Answers: Record<string, string> = {};

  let p1Correct = 0;
  let p2TotalScore = 0;
  let p3Correct = 0;

  for (const q of questions) {
    const qNum = String(q.orderIndex);

    if (q.partNumber === 1) {
      const correctProb = level === "HIGH" ? 0.92 : level === "MEDIUM" ? 0.75 : 0.5;
      if (Math.random() < correctProb) {
        p1Answers[qNum] = q.correctOption || "A";
        p1Correct++;
      } else {
        const options = ["A", "B", "C", "D"].filter((o) => o !== q.correctOption);
        p1Answers[qNum] = options[Math.floor(Math.random() * options.length)];
      }
      continue;
    }

    if (q.partNumber === 2 && q.statementsJson) {
      const res = simulatePart2Question(q.statementsJson, level);
      p2Answers[qNum] = res.answers;
      p2TotalScore += res.score;
      continue;
    }

    if (q.partNumber === 3) {
      const correctProb = level === "HIGH" ? 0.8 : level === "MEDIUM" ? 0.5 : 0.25;
      const baseVal = q.shortAnswerValue ?? 10;
      if (Math.random() < correctProb) {
        p3Answers[qNum] = String(baseVal);
        p3Correct++;
      } else {
        const val = baseVal * (Math.random() > 0.5 ? 0.8 : 1.25);
        p3Answers[qNum] = String(Math.round(val * 10) / 10);
      }
    }
  }

  const part1Score = Math.round(p1Correct * 0.25 * 100) / 100;
  const part2Score = Math.round(p2TotalScore * 100) / 100;
  const part3Score = Math.round(p3Correct * 0.25 * 100) / 100;
  const totalScore = Math.min(10.0, Math.round((part1Score + part2Score + part3Score) * 100) / 100);

  return {
    answers: { part1: p1Answers, part2: p2Answers, part3: p3Answers },
    part1Score,
    part2Score,
    part3Score,
    totalScore,
  };
}

export async function ensureRealisticClassroomSubmissions(): Promise<void> {
  const count = await prisma.examSubmission.count();
  if (count >= 12) {
    return;
  }

  const exam1 = await prisma.exam.findFirst({
    where: { code: "THPT2025-HOA-001" },
    include: { questions: { orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }] } },
  });

  const exam2 = await prisma.exam.findFirst({
    where: { code: "THPT2025-HOA-002" },
    include: { questions: { orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }] } },
  });

  if (!exam1) return;

  for (const s of DEMO_STUDENT_PROFILES) {
    let user = await prisma.user.findUnique({ where: { email: s.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: s.email,
          fullName: s.name,
          passwordHash: "$2a$10$ChemVerseSampleHash2025GDPT18",
          role: "STUDENT",
          grade: 12,
          isEmailVerified: true,
        },
      });
    }

    const { answers, part1Score, part2Score, part3Score, totalScore } = simulateAnswersForExam(
      exam1.questions,
      s.level
    );

    await prisma.examSubmission.create({
      data: {
        examId: exam1.id,
        userId: user.id,
        answersJson: JSON.stringify(answers),
        part1Score,
        part2Score,
        part3Score,
        totalScore,
        timeSpentSeconds: Math.floor(Math.random() * 600) + 1800,
        misconceptionAnalysis: JSON.stringify({
          strengths: ["Làm tốt các câu hỏi nhận biết cơ bản"],
          misconceptions: ["Mắc bẫy ở câu thí nghiệm ester và câu tính khối lượng kết tủa"],
        }),
      },
    });

    if (exam2 && Math.random() > 0.4) {
      const ex2Res = simulateAnswersForExam(exam2.questions, s.level);
      await prisma.examSubmission.create({
        data: {
          examId: exam2.id,
          userId: user.id,
          answersJson: JSON.stringify(ex2Res.answers),
          part1Score: ex2Res.part1Score,
          part2Score: ex2Res.part2Score,
          part3Score: ex2Res.part3Score,
          totalScore: ex2Res.totalScore,
          timeSpentSeconds: Math.floor(Math.random() * 500) + 2000,
          misconceptionAnalysis: JSON.stringify({
            strengths: ["Nắm được phương pháp bảo toàn mol nguyên tố"],
            misconceptions: ["Mắc bẫy ở mệnh đề điện phân dung dịch Cu và Ag"],
          }),
        },
      });
    }
  }
}
