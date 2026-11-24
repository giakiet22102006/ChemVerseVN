import { prisma } from "./prisma";
import { MisconceptionCategory } from "./ai-exam-generator";

// ============================================================================
// CHEMVERSE VN — CLASSROOM KNOWLEDGE GAP HEATMAP & ANALYTICS SERVICE
// Phân tích lỗ hổng kiến thức, bẫy Đúng/Sai và ma trận chuyên đề cho Giáo viên
// ============================================================================

export interface TopicHeatmapItem {
  topicId: string;
  topicCode: string;
  topicTitle: string;
  elementSymbol: string;
  grade: number;
  colorAccent: string;
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  errorRate: number; // Tỷ lệ sai %
  correctRate: number; // Tỷ lệ đúng %
  riskLevel: "CRITICAL" | "WARNING" | "SAFE";
  dominantMisconception: MisconceptionCategory;
  dominantMisconceptionLabel: string;
  pedagogicalSuggestion: string;
}

export interface StatementHeatmapItem {
  examId: string;
  examCode: string;
  examTitle: string;
  questionId: string;
  questionNumber: number; // 19, 20, 21, 22...
  topicTitle: string;
  statementKey: "a" | "b" | "c" | "d";
  statementText: string;
  isTrue: boolean;
  trapExplanation: string;
  totalAttempts: number;
  wrongCount: number;
  correctCount: number;
  errorRate: number; // Tỷ lệ % học sinh cả lớp chọn sai mệnh đề này
  misconceptionCategory: MisconceptionCategory;
  misconceptionCategoryLabel: string;
  severity: "HIGH" | "MEDIUM" | "LOW"; // HIGH >= 60%, MEDIUM >= 35%, LOW < 35%
  pedagogicalAction: string;
}

export interface MisconceptionCategorySummary {
  category: MisconceptionCategory;
  label: string;
  count: number;
  percentage: number;
  description: string;
  classroomAction: string;
}

export interface ClassroomOverviewStats {
  totalSubmissions: number;
  uniqueStudents: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  medianScore: number;
  partAverageScores: {
    part1: number; // / 4.5đ
    part2: number; // / 4.0đ
    part3: number; // / 1.5đ
  };
  scoreTiers: {
    excellent: number; // >= 8.0
    good: number;      // 6.5 - 7.9
    average: number;   // 5.0 - 6.4
    atRisk: number;    // < 5.0
  };
}

export interface AtRiskStudentItem {
  userId: string;
  fullName: string;
  email: string;
  grade: number;
  latestScore: number;
  weakestTopics: string[];
  primaryMisconception: string;
  recommendedReview: string;
}

export interface ClassroomAnalyticsResponse {
  ok: boolean;
  generatedAt: string;
  filters: {
    examId?: string;
    grade?: number;
  };
  overview: ClassroomOverviewStats;
  topicHeatmap: TopicHeatmapItem[];
  statementHeatmap: StatementHeatmapItem[];
  topTraps: StatementHeatmapItem[];
  misconceptionDistribution: MisconceptionCategorySummary[];
  atRiskStudents: AtRiskStudentItem[];
}

// ----------------------------------------------------------------------------
// 1. PHÂN LOẠI NGUYÊN NHÂN LỖ HỔNG KIẾN THỨC (MISCONCEPTION CLASSIFIER)
// ----------------------------------------------------------------------------

export function classifyMisconception(
  statementText: string = "",
  trapExplanation: string = "",
  stemText: string = "",
  conservationMethod: string = ""
): { category: MisconceptionCategory; label: string; action: string } {
  const combined = `${statementText} ${trapExplanation} ${stemText} ${conservationMethod}`.toLowerCase();

  // 1. Lỗi Hiệu suất & Làm tròn số học
  if (
    combined.includes("hiệu suất") ||
    combined.includes("h%") ||
    combined.includes("làm tròn") ||
    combined.includes("dung sai") ||
    combined.includes("thực tế") ||
    combined.includes("tạp chất") ||
    combined.includes("quên nhân") ||
    combined.includes("quên chia")
  ) {
    return {
      category: "EFFICIENCY_ROUNDING",
      label: "Quên hiệu suất / Làm tròn số học",
      action: "Nhắc học sinh luôn vẽ sơ đồ chuyển hóa và nhân chia hiệu suất H% theo chiều thuận/nghịch trước khi bấm máy.",
    };
  }

  // 2. Lỗi Danh pháp IUPAC mới GDPT 2018
  if (
    combined.includes("danh pháp") ||
    combined.includes("tên gọi") ||
    combined.includes("iupac") ||
    combined.includes("gốc") ||
    combined.includes("thay thế") ||
    combined.includes("đọc là") ||
    combined.includes("nhánh") ||
    combined.includes("ethanoate") ||
    combined.includes("methanoate") ||
    combined.includes("ethanal") ||
    combined.includes("propanone") ||
    combined.includes("sodium") ||
    combined.includes("copper") ||
    combined.includes("iron") ||
    combined.includes("đồng phân")
  ) {
    return {
      category: "IUPAC_NOMENCLATURE",
      label: "Sai danh pháp IUPAC GDPT 2018",
      action: "Tổ chức kiểm tra nhanh 5 phút đầu giờ bảng tra cứu danh pháp IUPAC thay thế (gốc alkyl + carboxylate/carbonyl/amine).",
    };
  }

  // 3. Lỗi Công thức Bảo toàn (e, khối lượng, nguyên tố, điện tích)
  if (
    combined.includes("bảo toàn") ||
    combined.includes("bảo toàn e") ||
    combined.includes("bảo toàn electron") ||
    combined.includes("bảo toàn khối lượng") ||
    combined.includes("bảo toàn nguyên tố") ||
    combined.includes("bảo toàn điện tích") ||
    combined.includes("faraday") ||
    combined.includes("sức điện động") ||
    combined.includes("thế điện cực") ||
    combined.includes("ph =") ||
    combined.includes("mol e") ||
    combined.includes("trao đổi e")
  ) {
    return {
      category: "CONSERVATION_FORMULA",
      label: "Sai công thức Bảo toàn",
      action: "Hướng dẫn học sinh thiết lập phương trình bảo toàn tổng mol electron nhường = nhận và kiểm tra bảo toàn điện tích.",
    };
  }

  // 4. Lỗi Bản chất Thí nghiệm & Hiện tượng thực tế (mặc định cho các câu hỏi thí nghiệm)
  return {
    category: "LAB_PRACTICAL",
    label: "Sai bản chất thí nghiệm & Hiện tượng",
    action: "Chiếu lại video mô phỏng thí nghiệm thật, nhấn mạnh khối lượng riêng tách lớp (nổi/chìm) và cơ chế đun cách thủy.",
  };
}

// ----------------------------------------------------------------------------
// 2. SERVICE TỔNG HỢP VÀ PHÂN TÍCH TOÀN BỘ KẾT QUẢ BÀI NỘP CỦA HỌC SINH
// ----------------------------------------------------------------------------

export async function generateClassroomAnalytics(filterParams?: {
  teacherId?: string;
  examId?: string;
  grade?: number;
}): Promise<ClassroomAnalyticsResponse> {
  // Truy vấn danh sách bài nộp thỏa mãn bộ lọc của giáo viên
  const whereClause: any = {};
  if (filterParams?.examId) {
    whereClause.examId = filterParams.examId;
  }
  if (filterParams?.grade) {
    whereClause.exam = { ...(whereClause.exam || {}), grade: filterParams.grade };
  }

  if (filterParams?.teacherId) {
    const [teacherExams, teacherClassrooms] = await Promise.all([
      prisma.exam.findMany({
        where: { createdById: filterParams.teacherId },
        select: { id: true },
      }),
      prisma.classroom.findMany({
        where: { teacherId: filterParams.teacherId },
        select: {
          id: true,
          members: {
            where: { status: "APPROVED" },
            select: { studentId: true },
          },
          assignments: {
            select: { examId: true },
          },
        },
      }),
    ]);

    const approvedStudentIds = Array.from(
      new Set(teacherClassrooms.flatMap((c) => c.members.map((m) => m.studentId)))
    );
    const allowedExamIds = Array.from(
      new Set([
        ...teacherExams.map((e) => e.id),
        ...teacherClassrooms.flatMap((c) => c.assignments.map((a) => a.examId)),
      ])
    );

    // Chỉ thống kê bài nộp của học sinh đã được duyệt (APPROVED) thuộc các lớp của giáo viên
    if (approvedStudentIds.length === 0 || allowedExamIds.length === 0) {
      return buildEmptyAnalyticsResponse(filterParams);
    }

    whereClause.userId = { in: approvedStudentIds };
    if (filterParams.examId) {
      if (!allowedExamIds.includes(filterParams.examId)) {
        return buildEmptyAnalyticsResponse(filterParams);
      }
    } else {
      whereClause.examId = { in: allowedExamIds };
    }
  }

  const submissions = await prisma.examSubmission.findMany({
    where: whereClause,
    include: {
      user: {
        select: { id: true, fullName: true, email: true, grade: true },
      },
      exam: {
        include: {
          questions: {
            include: {
              topic: true,
            },
            orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
          },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });

  // Nếu không có bài nộp nào
  if (submissions.length === 0) {
    return buildEmptyAnalyticsResponse(filterParams);
  }

  // 1. Thống kê tổng quan lớp học
  const totalSubmissions = submissions.length;
  const uniqueStudentsSet = new Set(submissions.map((s) => s.userId));
  const uniqueStudents = uniqueStudentsSet.size;

  const totalScores = submissions.map((s) => s.totalScore);
  const averageScore = Math.round((totalScores.reduce((a, b) => a + b, 0) / totalSubmissions) * 100) / 100;
  const highestScore = Math.max(...totalScores);
  const lowestScore = Math.min(...totalScores);

  const sortedScores = [...totalScores].sort((a, b) => a - b);
  const medianScore =
    sortedScores.length % 2 === 0
      ? Math.round(((sortedScores[sortedScores.length / 2 - 1] + sortedScores[sortedScores.length / 2]) / 2) * 100) / 100
      : sortedScores[Math.floor(sortedScores.length / 2)];

  const p1Avg = Math.round((submissions.reduce((a, b) => a + b.part1Score, 0) / totalSubmissions) * 100) / 100;
  const p2Avg = Math.round((submissions.reduce((a, b) => a + b.part2Score, 0) / totalSubmissions) * 100) / 100;
  const p3Avg = Math.round((submissions.reduce((a, b) => a + b.part3Score, 0) / totalSubmissions) * 100) / 100;

  const scoreTiers = {
    excellent: submissions.filter((s) => s.totalScore >= 8.0).length,
    good: submissions.filter((s) => s.totalScore >= 6.5 && s.totalScore < 8.0).length,
    average: submissions.filter((s) => s.totalScore >= 5.0 && s.totalScore < 6.5).length,
    atRisk: submissions.filter((s) => s.totalScore < 5.0).length,
  };

  // 2. Thống kê Bản đồ nhiệt từng Mệnh đề (Part II Statements Heatmap)
  const statementMap = new Map<
    string,
    {
      examId: string;
      examCode: string;
      examTitle: string;
      questionId: string;
      questionNumber: number;
      topicTitle: string;
      statementKey: "a" | "b" | "c" | "d";
      statementText: string;
      isTrue: boolean;
      trapExplanation: string;
      attempts: number;
      wrongs: number;
      misconceptionCategory: MisconceptionCategory;
      misconceptionLabel: string;
      pedagogicalAction: string;
    }
  >();

  // 3. Thống kê Bản đồ nhiệt từng Chuyên đề (Topic Heatmap)
  const topicStatsMap = new Map<
    string,
    {
      topicId: string;
      topicCode: string;
      topicTitle: string;
      elementSymbol: string;
      grade: number;
      colorAccent: string;
      attempts: number;
      wrongs: number;
      rights: number;
      misconceptionCounts: Record<MisconceptionCategory, number>;
    }
  >();

  // 4. Thống kê 4 nhóm nguyên nhân sai lớn của cả lớp và theo từng học sinh
  const categoryCountMap: Record<MisconceptionCategory, number> = {
    IUPAC_NOMENCLATURE: 0,
    LAB_PRACTICAL: 0,
    CONSERVATION_FORMULA: 0,
    EFFICIENCY_ROUNDING: 0,
  };

  const studentErrorStatsMap = new Map<
    string,
    {
      misconceptionCounts: Record<MisconceptionCategory, number>;
      topicStats: Map<string, { title: string; attempts: number; wrongs: number }>;
    }
  >();

  // Duyệt qua từng bài nộp để tổng hợp chi tiết
  for (const sub of submissions) {
    let answersObj: any = {};
    try {
      answersObj = typeof sub.answersJson === "string" ? JSON.parse(sub.answersJson) : sub.answersJson;
    } catch {
      answersObj = {};
    }

    if (!studentErrorStatsMap.has(sub.userId)) {
      studentErrorStatsMap.set(sub.userId, {
        misconceptionCounts: {
          IUPAC_NOMENCLATURE: 0,
          LAB_PRACTICAL: 0,
          CONSERVATION_FORMULA: 0,
          EFFICIENCY_ROUNDING: 0,
        },
        topicStats: new Map(),
      });
    }
    const studentErrorStat = studentErrorStatsMap.get(sub.userId)!;

    const examQuestions = sub.exam.questions;

    for (const q of examQuestions) {
      // Xác định topic liên quan
      const topic = q.topic || {
        id: `topic-${q.topicId || "general"}`,
        code: "CHEM-GEN",
        title: "Tổng hợp Kiến thức Hóa học",
        elementSymbol: "Cv",
        grade: sub.exam.grade,
        colorAccent: "#00F5D4",
      };

      if (!topicStatsMap.has(topic.id)) {
        topicStatsMap.set(topic.id, {
          topicId: topic.id,
          topicCode: topic.code,
          topicTitle: topic.title,
          elementSymbol: topic.elementSymbol || "Ch",
          grade: topic.grade,
          colorAccent: topic.colorAccent || "#00F5D4",
          attempts: 0,
          wrongs: 0,
          rights: 0,
          misconceptionCounts: {
            IUPAC_NOMENCLATURE: 0,
            LAB_PRACTICAL: 0,
            CONSERVATION_FORMULA: 0,
            EFFICIENCY_ROUNDING: 0,
          },
        });
      }
      const tStat = topicStatsMap.get(topic.id)!;

      if (!studentErrorStat.topicStats.has(topic.id)) {
        studentErrorStat.topicStats.set(topic.id, {
          title: topic.title,
          attempts: 0,
          wrongs: 0,
        });
      }
      const stTopicStat = studentErrorStat.topicStats.get(topic.id)!;

      // Xử lý Phần II: Đúng/Sai chùm 4 mệnh đề
      if (q.partNumber === 2 && q.statementsJson) {
        let statements: Array<{ key: "a" | "b" | "c" | "d"; text: string; isTrue: boolean; trapExplanation?: string }> = [];
        try {
          statements = JSON.parse(q.statementsJson);
        } catch {
          statements = [];
        }

        const userAnsForQ =
          answersObj.part2?.[String(q.orderIndex)] ||
          answersObj.part2?.[q.id] ||
          {};

        for (const st of statements) {
          const stmtId = `${q.id}-${st.key}`;
          const isUserProvided = typeof userAnsForQ[st.key] === "boolean";
          const userVal = Boolean(userAnsForQ[st.key]);
          const isCorrect = isUserProvided && userVal === Boolean(st.isTrue);

          const classification = classifyMisconception(
            st.text,
            st.trapExplanation,
            q.stem,
            q.conservationMethod || ""
          );

          if (!statementMap.has(stmtId)) {
            statementMap.set(stmtId, {
              examId: sub.exam.id,
              examCode: sub.exam.code,
              examTitle: sub.exam.title,
              questionId: q.id,
              questionNumber: q.orderIndex,
              topicTitle: topic.title,
              statementKey: st.key,
              statementText: st.text,
              isTrue: st.isTrue,
              trapExplanation: st.trapExplanation || q.explanation,
              attempts: 0,
              wrongs: 0,
              misconceptionCategory: classification.category,
              misconceptionLabel: classification.label,
              pedagogicalAction: classification.action,
            });
          }

          const stmtStat = statementMap.get(stmtId)!;
          stmtStat.attempts += 1;
          tStat.attempts += 1;
          stTopicStat.attempts += 1;

          if (!isCorrect) {
            stmtStat.wrongs += 1;
            tStat.wrongs += 1;
            tStat.misconceptionCounts[classification.category] += 1;
            categoryCountMap[classification.category] += 1;
            stTopicStat.wrongs += 1;
            studentErrorStat.misconceptionCounts[classification.category] += 1;
          } else {
            tStat.rights += 1;
          }
        }
      } else if (q.partNumber === 1) {
        // Phần I: Trắc nghiệm 4 lựa chọn
        const userChoice = answersObj.part1?.[String(q.orderIndex)] || answersObj.part1?.[q.id];
        const isCorrect = userChoice && q.correctOption && String(userChoice).toUpperCase() === q.correctOption.toUpperCase();

        tStat.attempts += 1;
        stTopicStat.attempts += 1;
        if (isCorrect) {
          tStat.rights += 1;
        } else {
          tStat.wrongs += 1;
          stTopicStat.wrongs += 1;
          const classification = classifyMisconception(
            q.stem,
            q.explanation,
            q.commonMisconception || "",
            q.conservationMethod || ""
          );
          tStat.misconceptionCounts[classification.category] += 1;
          categoryCountMap[classification.category] += 1;
          studentErrorStat.misconceptionCounts[classification.category] += 1;
        }
      } else if (q.partNumber === 3) {
        // Phần III: Trả lời ngắn điền số
        const userAns = answersObj.part3?.[String(q.orderIndex)] ?? answersObj.part3?.[q.id];
        const cleaned = userAns !== undefined && userAns !== null ? String(userAns).trim().replace(",", ".") : "";
        const parsed = cleaned !== "" ? Number(cleaned) : Number.NaN;
        const expected = q.shortAnswerValue ?? 0;
        const tol = q.shortAnswerTolerance ?? 0.05;
        const isCorrect = Number.isFinite(parsed) && Math.abs(parsed - expected) <= tol + 1e-9;

        tStat.attempts += 1;
        stTopicStat.attempts += 1;
        if (isCorrect) {
          tStat.rights += 1;
        } else {
          tStat.wrongs += 1;
          stTopicStat.wrongs += 1;
          const classification = classifyMisconception(
            q.stem,
            q.explanation,
            q.commonMisconception || "",
            q.conservationMethod || "Bảo toàn khối lượng và mol electron"
          );
          tStat.misconceptionCounts[classification.category] += 1;
          categoryCountMap[classification.category] += 1;
          studentErrorStat.misconceptionCounts[classification.category] += 1;
        }
      }
    }
  }

  // Chuyển statementMap thành mảng và tính tỷ lệ sai
  const statementHeatmap: StatementHeatmapItem[] = Array.from(statementMap.values()).map((s) => {
    const errorRate = s.attempts > 0 ? Math.round((s.wrongs / s.attempts) * 1000) / 10 : 0;
    const severity: "HIGH" | "MEDIUM" | "LOW" =
      errorRate >= 60 ? "HIGH" : errorRate >= 35 ? "MEDIUM" : "LOW";

    return {
      examId: s.examId,
      examCode: s.examCode,
      examTitle: s.examTitle,
      questionId: s.questionId,
      questionNumber: s.questionNumber,
      topicTitle: s.topicTitle,
      statementKey: s.statementKey,
      statementText: s.statementText,
      isTrue: s.isTrue,
      trapExplanation: s.trapExplanation,
      totalAttempts: s.attempts,
      wrongCount: s.wrongs,
      correctCount: s.attempts - s.wrongs,
      errorRate,
      misconceptionCategory: s.misconceptionCategory,
      misconceptionCategoryLabel: s.misconceptionLabel,
      severity,
      pedagogicalAction: s.pedagogicalAction,
    };
  });

  // Sắp xếp các mệnh đề có tỷ lệ sai cao nhất lên đầu
  statementHeatmap.sort((a, b) => b.errorRate - a.errorRate);

  // Top 5-10 bẫy lý thuyết nguy hiểm nhất lớp
  const topTraps = statementHeatmap.slice(0, 8);

  // Xử lý Bản đồ nhiệt từng Chuyên đề
  const topicHeatmap: TopicHeatmapItem[] = Array.from(topicStatsMap.values()).map((t) => {
    const errorRate = t.attempts > 0 ? Math.round((t.wrongs / t.attempts) * 1000) / 10 : 0;
    const correctRate = Math.round((100 - errorRate) * 10) / 10;
    const riskLevel: "CRITICAL" | "WARNING" | "SAFE" =
      errorRate >= 50 ? "CRITICAL" : errorRate >= 30 ? "WARNING" : "SAFE";

    // Tìm nhóm lỗi chiếm tỷ lệ cao nhất trong chuyên đề này
    let maxCategory: MisconceptionCategory = "LAB_PRACTICAL";
    let maxCount = -1;
    for (const [cat, cnt] of Object.entries(t.misconceptionCounts)) {
      if (cnt > maxCount) {
        maxCount = cnt;
        maxCategory = cat as MisconceptionCategory;
      }
    }

    const catInfo = getMisconceptionCategoryMeta(maxCategory);

    return {
      topicId: t.topicId,
      topicCode: t.topicCode,
      topicTitle: t.topicTitle,
      elementSymbol: t.elementSymbol,
      grade: t.grade,
      colorAccent: t.colorAccent,
      totalAttempts: t.attempts,
      correctAttempts: t.rights,
      wrongAttempts: t.wrongs,
      errorRate,
      correctRate,
      riskLevel,
      dominantMisconception: maxCategory,
      dominantMisconceptionLabel: catInfo.label,
      pedagogicalSuggestion: catInfo.classroomAction,
    };
  });

  topicHeatmap.sort((a, b) => b.errorRate - a.errorRate);

  // Thống kê phân bố 4 nhóm nguyên nhân sai lớn
  const totalMisconceptions = Object.values(categoryCountMap).reduce((a, b) => a + b, 0) || 1;
  const misconceptionDistribution: MisconceptionCategorySummary[] = [
    {
      category: "LAB_PRACTICAL",
      ...getMisconceptionCategoryMeta("LAB_PRACTICAL"),
      count: categoryCountMap.LAB_PRACTICAL,
      percentage: Math.round((categoryCountMap.LAB_PRACTICAL / totalMisconceptions) * 1000) / 10,
    },
    {
      category: "CONSERVATION_FORMULA",
      ...getMisconceptionCategoryMeta("CONSERVATION_FORMULA"),
      count: categoryCountMap.CONSERVATION_FORMULA,
      percentage: Math.round((categoryCountMap.CONSERVATION_FORMULA / totalMisconceptions) * 1000) / 10,
    },
    {
      category: "IUPAC_NOMENCLATURE",
      ...getMisconceptionCategoryMeta("IUPAC_NOMENCLATURE"),
      count: categoryCountMap.IUPAC_NOMENCLATURE,
      percentage: Math.round((categoryCountMap.IUPAC_NOMENCLATURE / totalMisconceptions) * 1000) / 10,
    },
    {
      category: "EFFICIENCY_ROUNDING",
      ...getMisconceptionCategoryMeta("EFFICIENCY_ROUNDING"),
      count: categoryCountMap.EFFICIENCY_ROUNDING,
      percentage: Math.round((categoryCountMap.EFFICIENCY_ROUNDING / totalMisconceptions) * 1000) / 10,
    },
  ];
  misconceptionDistribution.sort((a, b) => b.count - a.count);

  // Danh sách học sinh cần lưu ý (At-Risk Students)
  const studentSubmissionsMap = new Map<string, typeof submissions>();
  for (const s of submissions) {
    if (!studentSubmissionsMap.has(s.userId)) {
      studentSubmissionsMap.set(s.userId, []);
    }
    studentSubmissionsMap.get(s.userId)!.push(s);
  }

  const atRiskStudents: AtRiskStudentItem[] = [];
  for (const [userId, subs] of studentSubmissionsMap.entries()) {
    const latestSub = subs[0];
    const avgScore = subs.reduce((a, b) => a + b.totalScore, 0) / subs.length;

    if (avgScore < 6.5) {
      const ownStats = studentErrorStatsMap.get(userId);
      const sortedOwnCats = ownStats
        ? (Object.entries(ownStats.misconceptionCounts) as Array<[MisconceptionCategory, number]>).sort(
            (a, b) => b[1] - a[1]
          )
        : [];
      const topOwnEntry = sortedOwnCats.find(([, cnt]) => cnt > 0);
      const topOwnMeta = topOwnEntry ? getMisconceptionCategoryMeta(topOwnEntry[0]) : null;

      const ownWeakTopics = ownStats
        ? Array.from(ownStats.topicStats.values())
            .filter((t) => t.wrongs > 0)
            .sort(
              (a, b) =>
                b.wrongs / Math.max(1, b.attempts) - a.wrongs / Math.max(1, a.attempts) ||
                b.wrongs - a.wrongs
            )
            .slice(0, 2)
            .map((t) => t.title)
        : [];

      atRiskStudents.push({
        userId,
        fullName: latestSub.user.fullName,
        email: latestSub.user.email,
        grade: latestSub.user.grade,
        latestScore: latestSub.totalScore,
        weakestTopics:
          ownWeakTopics.length > 0
            ? ownWeakTopics
            : topicHeatmap.slice(0, 2).map((t) => t.topicTitle),
        primaryMisconception:
          topOwnMeta?.label ||
          misconceptionDistribution[0]?.label ||
          "Sai bản chất thí nghiệm & Hiện tượng",
        recommendedReview: topOwnMeta
          ? `${topOwnMeta.classroomAction} Luyện thêm với Socratic AI (/student/ai-tutor).`
          : "Gợi ý làm lại bài luyện tập Socratic AI (/student/ai-tutor) và xem lại bẫy Đúng/Sai.",
      });
    }
  }

  atRiskStudents.sort((a, b) => a.latestScore - b.latestScore);

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    filters: filterParams || {},
    overview: {
      totalSubmissions,
      uniqueStudents,
      averageScore,
      highestScore,
      lowestScore,
      medianScore,
      partAverageScores: {
        part1: p1Avg,
        part2: p2Avg,
        part3: p3Avg,
      },
      scoreTiers,
    },
    topicHeatmap,
    statementHeatmap,
    topTraps,
    misconceptionDistribution,
    atRiskStudents,
  };
}

function getMisconceptionCategoryMeta(category: MisconceptionCategory): {
  label: string;
  description: string;
  classroomAction: string;
} {
  switch (category) {
    case "IUPAC_NOMENCLATURE":
      return {
        label: "Sai danh pháp IUPAC GDPT 2018",
        description: "Nhầm lẫn tên gọi mới của gốc alkyl, acid carboxylate, hợp chất carbonyl và kim loại chuyển tiếp.",
        classroomAction: "Tổ chức truy bài đầu giờ bằng Flashcard thẻ nguyên tố và bảng danh pháp thay thế.",
      };
    case "LAB_PRACTICAL":
      return {
        label: "Sai bản chất thí nghiệm & Hiện tượng",
        description: "Mắc bẫy về thứ tự thêm thuốc thử, nhiệt độ phản ứng, hiện tượng màu sắc và sự tách lớp dung dịch.",
        classroomAction: "Sử dụng phòng Thí nghiệm Ảo (/student/virtual-lab) để học sinh trực quan hóa cơ chế phản ứng.",
      };
    case "CONSERVATION_FORMULA":
      return {
        label: "Sai công thức Bảo toàn",
        description: "Sai lệch khi lập hệ phương trình bảo toàn electron, bảo toàn khối lượng hoặc bảo toàn mol nguyên tố.",
        classroomAction: "Rèn luyện chuyên đề 'Kỹ thuật 4 Định luật Bảo toàn' trên Gia sư Socratic AI.",
      };
    case "EFFICIENCY_ROUNDING":
      return {
        label: "Quên hiệu suất / Làm tròn số học",
        description: "Bỏ quên nhân chia hiệu suất phản ứng H% hoặc sai số làm tròn số thập phân trong câu trả lời ngắn.",
        classroomAction: "Quy ước bước kiểm tra 30 giây cuối cùng trước khi điền số đáp án Phần III.",
      };
  }
}

function buildEmptyAnalyticsResponse(filterParams?: { teacherId?: string; examId?: string; grade?: number }): ClassroomAnalyticsResponse {
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    filters: filterParams || {},
    overview: {
      totalSubmissions: 0,
      uniqueStudents: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      medianScore: 0,
      partAverageScores: { part1: 0, part2: 0, part3: 0 },
      scoreTiers: { excellent: 0, good: 0, average: 0, atRisk: 0 },
    },
    topicHeatmap: [],
    statementHeatmap: [],
    topTraps: [],
    misconceptionDistribution: [],
    atRiskStudents: [],
  };
}

// ----------------------------------------------------------------------------
// 3. KHỞI TẠO BỘ DỮ LIỆU BÀI NỘP LỚP HỌC MẪU NẾU CHƯA ĐỦ BÀI NỘP
// Đảm bảo Bản đồ nhiệt Lỗ hổng luôn sinh động, khoa học và sẵn sàng kiểm thử ngay
// ----------------------------------------------------------------------------

export async function ensureRealisticClassroomSubmissions(): Promise<void> {
  const count = await prisma.examSubmission.count();
  if (count >= 12) {
    return; // Đã có đủ dữ liệu bài làm của học sinh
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

  // Danh sách học sinh mẫu đại diện lớp 12A1
  const studentProfiles = [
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

  for (const s of studentProfiles) {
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

    // Tạo bài làm mô phỏng cho Exam 1
    const { answers, part1Score, part2Score, part3Score, totalScore } = simulateAnswersForExam(
      exam1.questions,
      s.level as "HIGH" | "MEDIUM" | "LOW"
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

    // Nếu có Exam 2, tạo thêm cho một nửa số học sinh
    if (exam2 && Math.random() > 0.4) {
      const ex2Res = simulateAnswersForExam(
        exam2.questions,
        s.level as "HIGH" | "MEDIUM" | "LOW"
      );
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

function simulateAnswersForExam(
  questions: any[],
  level: "HIGH" | "MEDIUM" | "LOW"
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
      // Xác suất đúng tùy theo level
      const correctProb = level === "HIGH" ? 0.92 : level === "MEDIUM" ? 0.75 : 0.5;
      const isRight = Math.random() < correctProb;
      if (isRight) {
        p1Answers[qNum] = q.correctOption || "A";
        p1Correct++;
      } else {
        const options = ["A", "B", "C", "D"].filter((o) => o !== q.correctOption);
        p1Answers[qNum] = options[Math.floor(Math.random() * options.length)];
      }
    } else if (q.partNumber === 2 && q.statementsJson) {
      let stmts: any[] = [];
      try {
        stmts = JSON.parse(q.statementsJson);
      } catch {
        stmts = [];
      }

      p2Answers[qNum] = {};
      let subsRightInThisQ = 0;

      for (const st of stmts) {
        // Tỷ lệ mắc bẫy: các mệnh đề sai thường gài bẫy tinh vi, học sinh hay tưởng là đúng
        let isRight = false;
        if (level === "HIGH") {
          isRight = Math.random() < 0.85;
        } else if (level === "MEDIUM") {
          // Bẫy thí nghiệm hoặc hiệu suất dễ sai
          isRight = st.isTrue ? Math.random() < 0.8 : Math.random() < 0.45;
        } else {
          isRight = st.isTrue ? Math.random() < 0.65 : Math.random() < 0.35;
        }

        p2Answers[qNum][st.key] = isRight ? st.isTrue : !st.isTrue;
        if (isRight) subsRightInThisQ++;
      }

      // Điểm lũy tiến Part II
      if (subsRightInThisQ === 1) p2TotalScore += 0.1;
      else if (subsRightInThisQ === 2) p2TotalScore += 0.25;
      else if (subsRightInThisQ === 3) p2TotalScore += 0.5;
      else if (subsRightInThisQ === 4) p2TotalScore += 1.0;
    } else if (q.partNumber === 3) {
      const correctProb = level === "HIGH" ? 0.8 : level === "MEDIUM" ? 0.5 : 0.25;
      const isRight = Math.random() < correctProb;
      if (isRight) {
        p3Answers[qNum] = String(q.shortAnswerValue ?? 10);
        p3Correct++;
      } else {
        // Trả lời sai do quên hiệu suất hoặc nhầm số
        const val = (q.shortAnswerValue ?? 10) * (Math.random() > 0.5 ? 0.8 : 1.25);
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
