"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Award,
  Bot,
  BrainCircuit,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Flame,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  UploadCloud,
  FileText,
  CheckCircle2,
  Copy,
  ExternalLink,
  Trash2,
  Plus,
  FileUp,
  Check,
  BookOpen,
  GraduationCap,
  Pencil,
  X,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { MisconceptionCategory } from "@/lib/ai-exam-generator";
import { TeacherClassroomManager } from "@/components/classroom/TeacherClassroomManager";

const COGNITIVE_LEVEL_LABELS: Record<string, string> = {
  NHAN_BIET: "Nhận biết",
  THONG_HIEU: "Thông hiểu",
  VAN_DUNG: "Vận dụng",
  VAN_DUNG_CAO: "Vận dụng cao",
};

// ============================================================================
// TYPES
// ============================================================================

interface TeacherOverviewResponse {
  ok: boolean;
  user: {
    fullName: string;
    email: string;
    role: string;
    activeSessionId: string;
    activeDeviceFingerprint: string | null;
  };
  stats: {
    studentCount: number;
    examCount: number;
    questionCount: number;
  };
  recentSubmissions: Array<{
    id: string;
    totalScore: number;
    part1Score: number;
    part2Score: number;
    part3Score: number;
    submittedAt: string;
    user: { fullName: string; email: string; grade: number };
    exam: { code: string; title: string };
  }>;
}

interface AnalyticsData {
  ok: boolean;
  overview: {
    totalSubmissions: number;
    uniqueStudents: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    medianScore: number;
    partAverageScores: {
      part1: number;
      part2: number;
      part3: number;
    };
    scoreTiers: {
      excellent: number;
      good: number;
      average: number;
      atRisk: number;
    };
  };
  topicHeatmap: Array<{
    topicId: string;
    topicCode: string;
    topicTitle: string;
    elementSymbol: string;
    grade: number;
    colorAccent: string;
    totalAttempts: number;
    correctAttempts: number;
    wrongAttempts: number;
    errorRate: number;
    correctRate: number;
    riskLevel: "CRITICAL" | "WARNING" | "SAFE";
    dominantMisconception: MisconceptionCategory;
    dominantMisconceptionLabel: string;
    pedagogicalSuggestion: string;
  }>;
  statementHeatmap: Array<{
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
    totalAttempts: number;
    wrongCount: number;
    correctCount: number;
    errorRate: number;
    misconceptionCategory: MisconceptionCategory;
    misconceptionCategoryLabel: string;
    severity: "HIGH" | "MEDIUM" | "LOW";
    pedagogicalAction: string;
  }>;
  topTraps: Array<{
    questionNumber: number;
    statementKey: string;
    statementText: string;
    isTrue: boolean;
    errorRate: number;
    trapExplanation: string;
    misconceptionCategoryLabel: string;
    pedagogicalAction: string;
  }>;
  misconceptionDistribution: Array<{
    category: MisconceptionCategory;
    label: string;
    count: number;
    percentage: number;
    description: string;
    classroomAction: string;
  }>;
  atRiskStudents: Array<{
    userId: string;
    fullName: string;
    email: string;
    grade: number;
    latestScore: number;
    weakestTopics: string[];
    primaryMisconception: string;
    recommendedReview: string;
  }>;
}

interface GeneratedExamState {
  title: string;
  description: string;
  grade: number;
  topic: string;
  isAiGenerated: boolean;
  aiModel?: string;
  fallbackUsed: boolean;
  warning?: string;
  stats: {
    totalQuestions: number;
    part1Count: number;
    part2Count: number;
    part3Count: number;
  };
  questions: any[];
  savedExam?: { id: string; code: string };
}

const SAMPLE_EXAM_TEXT = `ĐỀ THI KHẢO SÁT CHẤT LƯỢNG HÓA HỌC THPT 2025
Thời gian làm bài: 50 phút

PHẦN I: Câu trắc nghiệm nhiều phương án lựa chọn (Thí sinh trả lời từ câu 1 đến câu 18)

Câu 1: Chất nào sau đây là ester no, đơn chức, mạch hở?
A. C2H5COOCH3
B. CH2=CHCOOCH3
C. CH3COOH
D. C6H5COOCH3
Đáp án: A
Lời giải: Methyl propionate (C2H5COOCH3) có công thức phân tử C4H8O2, thuộc dãy đồng đẳng ester no, đơn chức, mạch hở.

Câu 2: Thủy phân hoàn toàn ethyl acetate trong dung dịch NaOH đun nóng thu được muối có công thức là
A. HCOONa.
B. CH3COONa.
C. C2H5COONa.
D. CH3ONa.
Đáp án: B
Lời giải: Phương trình: \\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}. Muối thu được là CH3COONa.

Câu 3: Kim loại nào sau đây có tính khử mạnh nhất trong dãy điện hóa?
A. Fe
B. Cu
C. Na
D. Ag
Đáp án: C
Lời giải: Sodium (Na) thuộc nhóm IA, có thế điện cực chuẩn âm nhất và tính khử mạnh nhất trong các kim loại trên.

PHẦN II: Câu trắc nghiệm Đúng/Sai (Thí sinh trả lời từ câu 1 đến câu 4)

Câu 19: Tiến hành thí nghiệm xà phòng hóa chất béo trong phòng thí nghiệm: Cho 2 ml dầu thực vật và 5 ml dung dịch NaOH 40% vào bát sứ, đun sôi nhẹ và khuấy đều trong 10 phút. Sau đó thêm 5 ml dung dịch NaCl bão hòa nóng, để nguội.
a) Phản ứng xảy ra trong bát sứ là phản ứng thủy phân ester trong môi trường kiềm (Đúng)
b) Thêm dung dịch NaCl bão hòa để tách muối của acid béo (xà phòng) nổi lên trên (Đúng)
c) Phần chất lỏng phía dưới bát sứ chứa glycerol và NaCl (Đúng)
d) Nếu thay dầu thực vật bằng dầu nhờn bôi trơn máy móc thì hiện tượng tương tự (Sai)
Lời giải: Dầu nhờn bôi trơn là hỗn hợp hydrocarbon không phản ứng với dung dịch kiềm nên phát biểu d sai.

PHẦN III: Câu trắc nghiệm trả lời ngắn (Thí sinh trả lời từ câu 23 đến câu 28)

Câu 23: Thủy phân hoàn toàn 8.8 gam ethyl acetate bằng 100 ml dung dịch NaOH 1.2M. Sau phản ứng cô cạn dung dịch thu được m gam chất rắn khan. Giá trị của m là bao nhiêu?
Đáp số: 9.0
Đơn vị: gam
Lời giải: n(ester) = 0.1 mol; n(NaOH) = 0.12 mol. Chất rắn gồm 0.1 mol CH3COONa (8.2g) và 0.02 mol NaOH dư (0.8g). Tổng m = 9.0 gam.`;

const AI_TOPICS_BY_GRADE: Record<number, Array<{ value: string; label: string }>> = {
  12: [
    {
      value: "Ester — Lipid. Xà phòng và Chất giặt rửa",
      label: "Ester — Lipid. Xà phòng và Chất giặt rửa (Lớp 12)",
    },
    {
      value: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
      label: "Carbohydrate (Glucose, Fructose, Sucrose...) (Lớp 12)",
    },
    {
      value: "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
      label: "Pin điện hóa & Điện phân (Lớp 12)",
    },
    {
      value: "Amine — Amino Acid — Peptide — Protein",
      label: "Amine — Amino Acid — Peptide — Protein (Lớp 12)",
    },
    {
      value: "Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper",
      label: "Đại cương Kim loại & Hợp chất Fe, Cu (Lớp 12)",
    },
    {
      value: "Polymer và Vật liệu Polymer",
      label: "Polymer và Vật liệu Polymer (Lớp 12)",
    },
  ],
  11: [
    {
      value: "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
      label: "Cân bằng hóa học & Acid - Base (Lớp 11)",
    },
    {
      value: "Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid",
      label: "Hợp chất Carbonyl & Carboxylic Acid (Lớp 11)",
    },
    {
      value: "Nitrogen, Sulfur và Hiện tượng Mưa acid",
      label: "Nitrogen, Sulfur và Mưa acid (Lớp 11)",
    },
  ],
  10: [
    {
      value: "Năng lượng Hóa học & Biến thiên Enthalpy",
      label: "Năng lượng Hóa học & Biến thiên Enthalpy (Lớp 10)",
    },
    {
      value: "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
      label: "Tốc độ phản ứng & Oxi hóa - Khử (Lớp 10)",
    },
    {
      value: "Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
      label: "Cấu tạo nguyên tử & Bảng tuần hoàn (Lớp 10)",
    },
  ],
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

function TeacherDashboardContent() {
  const searchParams = useSearchParams();
  const forbiddenPortal = searchParams.get("forbiddenPortal");

  // Tab State: "HEATMAP" | "AI_GENERATOR" | "OVERVIEW" | "UPLOAD_EXAM" | "CLASSROOMS"
  const [activeTab, setActiveTab] = useState<
    "HEATMAP" | "AI_GENERATOR" | "OVERVIEW" | "UPLOAD_EXAM" | "CLASSROOMS"
  >("OVERVIEW");

  // Đồng bộ Tab với URL Search Params & Custom Events từ thanh Navbar
  useEffect(() => {
    const tabParam = searchParams.get("tab")?.toUpperCase();
    if (
      tabParam === "AI_GENERATOR" ||
      tabParam === "HEATMAP" ||
      tabParam === "OVERVIEW" ||
      tabParam === "UPLOAD_EXAM" ||
      tabParam === "CLASSROOMS"
    ) {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  useEffect(() => {
    const handleSwitch = (e: any) => {
      if (e.detail) setActiveTab(e.detail);
    };
    window.addEventListener("teacher-switch-tab", handleSwitch);
    return () => window.removeEventListener("teacher-switch-tab", handleSwitch);
  }, []);

  // Overview Data
  const [data, setData] = useState<TeacherOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Analytics Heatmap Data
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [filterGrade, setFilterGrade] = useState<number | undefined>(undefined);

  // Teacher AI Assistant (Heatmap) State
  interface TeacherAiActionChip {
    label: string;
    href: string;
    type?: "lesson" | "exam" | "lab" | "classroom" | "tool";
  }
  interface TeacherAiMessage {
    id: string;
    sender: "user" | "ai" | string;
    content: string;
    actions?: TeacherAiActionChip[];
    toolsUsed?: string[];
  }
  const [heatmapAiOpen, setHeatmapAiOpen] = useState(true);
  const [heatmapAiConversationId, setHeatmapAiConversationId] = useState<string | null>(null);
  const [heatmapAiMessages, setHeatmapAiMessages] = useState<TeacherAiMessage[]>([]);
  const [heatmapAiInput, setHeatmapAiInput] = useState("");
  const [heatmapAiLoading, setHeatmapAiLoading] = useState(false);
  const [heatmapAiError, setHeatmapAiError] = useState<string | null>(null);
  const [heatmapAiHistoryLoaded, setHeatmapAiHistoryLoaded] = useState(false);

  const HEATMAP_AI_QUICK_PROMPTS = [
    "Tóm tắt lỗ hổng kiến thức nổi bật nhất của học sinh hiện tại",
    "Liệt kê học sinh cần phụ đạo và nháp nhận xét gửi phụ huynh",
    "Đề xuất kế hoạch ôn tập & tạo đề bù lỗ hổng cho khối lớp đang lọc",
  ];

  useEffect(() => {
    if (activeTab !== "HEATMAP" || heatmapAiHistoryLoaded) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/teacher/ai-assistant?contextType=teacher-dashboard");
        const json = await res.json();
        if (cancelled || !json?.ok) return;
        const matched =
          json.conversation?.contextType === "teacher-dashboard"
            ? json.conversation
            : Array.isArray(json.conversations)
            ? json.conversations.find((c: any) => c.contextType === "teacher-dashboard")
            : null;
        if (matched?.id) {
          if (matched.id === json.conversation?.id && Array.isArray(json.messages)) {
            setHeatmapAiConversationId(matched.id);
            setHeatmapAiMessages(json.messages);
          } else {
            const detailRes = await fetch(
              `/api/teacher/ai-assistant?conversationId=${encodeURIComponent(matched.id)}`
            );
            const detailJson = await detailRes.json();
            if (!cancelled && detailJson?.ok) {
              setHeatmapAiConversationId(matched.id);
              setHeatmapAiMessages(Array.isArray(detailJson.messages) ? detailJson.messages : []);
            }
          }
        }
      } catch {
        // Bỏ qua lỗi nạp lịch sử nền
      } finally {
        if (!cancelled) setHeatmapAiHistoryLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, heatmapAiHistoryLoaded]);

  const handleSendHeatmapAi = async (promptText?: string) => {
    const text = (promptText ?? heatmapAiInput).trim();
    if (!text || heatmapAiLoading) return;

    setHeatmapAiOpen(true);
    setHeatmapAiError(null);
    if (!promptText) setHeatmapAiInput("");

    const optimisticId = `tmp-user-${Date.now()}`;
    setHeatmapAiMessages((prev) => [
      ...prev,
      { id: optimisticId, sender: "user", content: text },
    ]);
    setHeatmapAiLoading(true);

    try {
      const res = await fetch("/api/teacher/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: heatmapAiConversationId,
          message: text,
          pageContext: {
            route: "/teacher/dashboard",
            entityType: "teacher-dashboard",
            clientSnapshot: {
              filterGrade: filterGrade ?? null,
              activeTab,
            },
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        setHeatmapAiError(json?.error || "Không thể kết nối Trợ lý AI.");
        return;
      }

      if (json.conversationId) {
        setHeatmapAiConversationId(json.conversationId);
      }
      setHeatmapAiMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: "ai",
          content: json.replyText || "",
          actions: Array.isArray(json.actions) ? json.actions : [],
          toolsUsed: Array.isArray(json.toolsUsed) ? json.toolsUsed : [],
        },
      ]);
    } catch {
      setHeatmapAiError("Lỗi mạng khi gọi Trợ lý AI Giáo viên.");
    } finally {
      setHeatmapAiLoading(false);
    }
  };

  // AI Exam Generator Form State
  const [genGrade, setGenGrade] = useState<number>(12);
  const [genTopic, setGenTopic] = useState<string>(AI_TOPICS_BY_GRADE[12][0].value);
  const [genP1Count, setGenP1Count] = useState<number>(18);
  const [genP2Count, setGenP2Count] = useState<number>(4);
  const [genP3Count, setGenP3Count] = useState<number>(6);
  const [ratioNhanBiet, setRatioNhanBiet] = useState<number>(40);
  const [ratioThongHieu, setRatioThongHieu] = useState<number>(40);
  const [ratioVanDung, setRatioVanDung] = useState<number>(20);

  const handleChangeGenGrade = (g: number) => {
    setGenGrade(g);
    const topicsForGrade = AI_TOPICS_BY_GRADE[g] || [];
    if (topicsForGrade.length > 0) {
      setGenTopic(topicsForGrade[0].value);
    }
  };

  const handleCognitiveRatioChange = (
    field: "nhanBiet" | "thongHieu" | "vanDung",
    rawValue: number
  ) => {
    const clamped = Math.max(0, Math.min(100, Math.round(rawValue)));
    const remaining = 100 - clamped;

    const splitRemaining = (curA: number, curB: number): [number, number] => {
      const sum = curA + curB;
      if (sum === 0) {
        const half = Math.floor(remaining / 2);
        return [half, remaining - half];
      }
      const nextA = Math.round((curA / sum) * remaining);
      return [nextA, remaining - nextA];
    };

    if (field === "nhanBiet") {
      const [nextThongHieu, nextVanDung] = splitRemaining(ratioThongHieu, ratioVanDung);
      setRatioNhanBiet(clamped);
      setRatioThongHieu(nextThongHieu);
      setRatioVanDung(nextVanDung);
    } else if (field === "thongHieu") {
      const [nextNhanBiet, nextVanDung] = splitRemaining(ratioNhanBiet, ratioVanDung);
      setRatioThongHieu(clamped);
      setRatioNhanBiet(nextNhanBiet);
      setRatioVanDung(nextVanDung);
    } else {
      const [nextNhanBiet, nextThongHieu] = splitRemaining(ratioNhanBiet, ratioThongHieu);
      setRatioVanDung(clamped);
      setRatioNhanBiet(nextNhanBiet);
      setRatioThongHieu(nextThongHieu);
    }
  };
  const [autoSaveToDb, setAutoSaveToDb] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedExam, setGeneratedExam] = useState<GeneratedExamState | null>(null);
  const [examPartFilter, setExamPartFilter] = useState<number>(0); // 0 = all, 1 = P1, 2 = P2, 3 = P3
  const [genCustomTitle, setGenCustomTitle] = useState<string>("");
  const [genCustomDesc, setGenCustomDesc] = useState<string>("");

  // Rename Exam State
  const [editingExam, setEditingExam] = useState<{ id: string; title: string; description: string } | null>(null);
  const [renameLoading, setRenameLoading] = useState(false);
  const [renameToast, setRenameToast] = useState<string | null>(null);

  // Upload Exam State (Tính năng Tải lên đề thi & Xuất bản online)
  const [uploadRawText, setUploadRawText] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadTitle, setUploadTitle] = useState("Đề Khảo Sát Năng Lực Hóa Học THPT 2025");
  const [uploadDesc, setUploadDesc] = useState("Đề thi trắc nghiệm Hóa học cấu trúc 3 phần chuẩn Bộ Giáo dục & Đào tạo 2025");
  const [uploadGrade, setUploadGrade] = useState<number>(12);
  const [uploadSeries, setUploadSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [uploadDuration, setUploadDuration] = useState<number>(50);
  const [isParsing, setIsParsing] = useState(false);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [parseBanner, setParseBanner] = useState<string | null>(null);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState<any[]>([]);
  const [publishedExamResult, setPublishedExamResult] = useState<any | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedExamId, setCopiedExamId] = useState<string | null>(null);

  // Danh Sách Đề Thi Do Giáo Viên Tạo
  const [myExams, setMyExams] = useState<any[]>([]);
  const [loadingMyExams, setLoadingMyExams] = useState(false);

  const fetchMyExams = async () => {
    setLoadingMyExams(true);
    try {
      const res = await fetch("/api/teacher/my-exams");
      const json = await res.json();
      if (json.ok) {
        setMyExams(json.exams || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMyExams(false);
    }
  };

  useEffect(() => {
    if (activeTab === "UPLOAD_EXAM" || activeTab === "AI_GENERATOR") {
      fetchMyExams();
    }
  }, [activeTab]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadFileName(file.name);
    setParseBanner(null);
    const lowerName = file.name.toLowerCase();

    // 1. Đối với file Word (.docx, .doc) hoặc PDF (.pdf):
    // Gửi multipart/form-data lên server để trích xuất văn bản thuần, không làm đơ/đứng trình duyệt người dùng!
    if (lowerName.endsWith(".docx") || lowerName.endsWith(".doc") || lowerName.endsWith(".pdf")) {
      setIsExtractingFile(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/teacher/upload-exam", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data.ok && data.rawText) {
          setUploadRawText(data.rawText);
          if (data.suggestedTitle) setUploadTitle(data.suggestedTitle);
          if (data.suggestedGrade) setUploadGrade(data.suggestedGrade);
          if (data.suggestedSeries) setUploadSeries(data.suggestedSeries);
          if (data.durationMinutes) setUploadDuration(data.durationMinutes);
          setParseBanner(
            `Đã đọc thành công ${data.rawText.length} ký tự từ file ${file.name}. Bấm nút "Phân Tích Cấu Trúc Đề Thi" bên dưới để trích xuất câu hỏi.`
          );
        } else {
          alert("Lỗi trích xuất file: " + (data.error || "Không thể đọc nội dung file"));
        }
      } catch (err: any) {
        alert("Lỗi kết nối khi trích xuất file: " + err.message);
      } finally {
        setIsExtractingFile(false);
        e.target.value = "";
      }
      return;
    }

    // 2. Đối với file văn bản thuần .txt hoặc .json: Đọc an toàn qua UTF-8
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (content) {
        setUploadRawText(content);
        setParseBanner(`Đã nạp file văn bản ${file.name} (${content.length} ký tự).`);
      }
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  const handleLoadSample = () => {
    setUploadFileName("Mau_De_Thi_THPT_2025.txt");
    setUploadTitle("Đề Thi Thử Hóa Học THPT 2025 — Chuyên Đề Ester & Hóa Học Hữu Cơ");
    setUploadRawText(SAMPLE_EXAM_TEXT);
    setParseBanner("Đã nạp đề mẫu chuẩn Bộ GD&ĐT 2025. Hãy bấm 'Phân Tích Cấu Trúc Đề Thi' bên dưới.");
  };

  const handleParseExam = async () => {
    if (!uploadRawText.trim()) {
      alert("Vui lòng chọn file hoặc dán nội dung đề thi trước khi bấm phân tích.");
      return;
    }
    setIsParsing(true);
    setPublishedExamResult(null);
    setParseBanner(null);
    setParseWarnings([]);
    try {
      const res = await fetch("/api/teacher/upload-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "parse", rawText: uploadRawText }),
      });
      const json = await res.json();
      if (json.ok) {
        setParsedQuestions(json.questions || []);
        if (json.suggestedTitle || json.title) setUploadTitle(json.suggestedTitle || json.title);
        if (json.suggestedGrade || json.grade) setUploadGrade(json.suggestedGrade || json.grade);
        if (json.suggestedSeries || json.textbookSeries) {
          setUploadSeries(json.suggestedSeries || json.textbookSeries);
        }
        if (json.durationMinutes) setUploadDuration(json.durationMinutes);
        setParseWarnings(Array.isArray(json.warnings) ? json.warnings : []);

        const engineLabel =
          json.parsedVia === "GEMINI_AI"
            ? "Trí tuệ nhân tạo Gemini AI"
            : json.parsedVia === "JSON_DIRECT"
            ? "Định dạng JSON có sẵn"
            : "Bộ phân tích thông minh chuẩn Bộ GD&ĐT 2025";
        const missingNote =
          json.missingAnswerCount > 0
            ? ` ⚠️ Lưu ý: Có ${json.missingAnswerCount} câu hỏi chưa có đáp án chuẩn trong file nguồn, vui lòng kiểm tra và bổ sung.`
            : "";
        setParseBanner(
          `Thành công! Đã trích xuất ${json.questions?.length || 0} câu hỏi bằng ${engineLabel}.${missingNote}`
        );
      } else {
        alert("Lỗi phân tích đề thi: " + (json.error || "Không xác định"));
      }
    } catch (e: any) {
      alert("Lỗi kết nối máy chủ: " + e.message);
    } finally {
      setIsParsing(false);
    }
  };

  const handlePublishExam = async () => {
    if (parsedQuestions.length === 0) {
      alert("Vui lòng phân tích đề thi để trích xuất ít nhất 1 câu hỏi trước khi xuất bản.");
      return;
    }
    setIsPublishing(true);
    try {
      const res = await fetch("/api/teacher/upload-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          title: uploadTitle,
          description: uploadDesc,
          grade: uploadGrade,
          textbookSeries: uploadSeries,
          durationMinutes: uploadDuration,
          questions: parsedQuestions,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setPublishedExamResult(json.exam);
        fetchMyExams();
      } else {
        alert("Lỗi xuất bản đề thi: " + (json.error || "Không xác định"));
      }
    } catch (e: any) {
      alert("Lỗi kết nối: " + e.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa đề thi này không? Học sinh sẽ không thể làm đề này nữa.")) return;
    try {
      const res = await fetch(`/api/teacher/my-exams?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.ok) {
        fetchMyExams();
      } else {
        alert(json.error || "Không thể xóa đề thi.");
      }
    } catch (e: any) {
      alert("Lỗi xóa đề thi: " + e.message);
    }
  };

  const copyShareLink = (examId: string) => {
    const url = `${window.location.origin}/student/exam/${examId}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setCopiedExamId(examId);
    setRenameToast("Đã sao chép liên kết bài thi vào bộ nhớ tạm!");
    setTimeout(() => {
      setCopiedLink(false);
      setCopiedExamId(null);
      setRenameToast(null);
    }, 2200);
  };

  // Load Overview Data
  useEffect(() => {
    fetch("/api/teacher/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setData(json);
      })
      .finally(() => setLoadingOverview(false));
  }, []);

  // Load Analytics Heatmap Data
  const fetchAnalytics = (grade?: number) => {
    setLoadingAnalytics(true);
    const url = grade ? `/api/teacher/analytics?grade=${grade}` : "/api/teacher/analytics";
    fetch(url, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setAnalytics(json);
      })
      .finally(() => setLoadingAnalytics(false));
  };

  useEffect(() => {
    fetchAnalytics(filterGrade);
  }, [filterGrade]);

  // Handle AI Exam Generation
  const handleGenerateExam = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade: genGrade,
          topic: genTopic,
          part1Count: genP1Count,
          part2Count: genP2Count,
          part3Count: genP3Count,
          cognitiveDistribution: {
            nhanBiet: ratioNhanBiet,
            thongHieu: ratioThongHieu,
            vanDung: ratioVanDung,
          },
          title: genCustomTitle.trim() || undefined,
          description: genCustomDesc.trim() || undefined,
          saveToDatabase: autoSaveToDb,
        }),
      });
      const result = await res.json();
      if (result.ok) {
        setGeneratedExam(result);
        fetchMyExams();
      } else {
        alert("Lỗi sinh đề: " + (result.error || "Không xác định"));
      }
    } catch (err: any) {
      alert("Lỗi kết nối máy chủ: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRenameExam = async () => {
    if (!editingExam || !editingExam.title.trim()) {
      alert("Tiêu đề đề thi không được để trống!");
      return;
    }
    setRenameLoading(true);
    try {
      const res = await fetch("/api/teacher/my-exams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingExam.id,
          title: editingExam.title.trim(),
          description: editingExam.description.trim(),
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setMyExams((prev) =>
          prev.map((e) =>
            e.id === editingExam.id
              ? { ...e, title: editingExam.title.trim(), description: editingExam.description.trim() }
              : e
          )
        );
        if (generatedExam?.savedExam?.id === editingExam.id) {
          setGeneratedExam((prev) =>
            prev ? { ...prev, title: editingExam.title.trim(), description: editingExam.description.trim() } : prev
          );
        }
        setEditingExam(null);
        setRenameToast("Đã đổi tên đề thi thành công!");
        setTimeout(() => setRenameToast(null), 3000);
      } else {
        alert("Lỗi đổi tên đề thi: " + (data.error || "Không xác định"));
      }
    } catch (e: any) {
      alert("Lỗi kết nối máy chủ: " + e.message);
    } finally {
      setRenameLoading(false);
    }
  };

  if (loadingOverview) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center text-slate-400 text-sm">
        <div className="w-10 h-10 border-2 border-[#00F5D4] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        Đang khởi động Không gian Giảng dạy &amp; Trí tuệ Nhân tạo Hóa học...
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8 overflow-x-hidden">
      {forbiddenPortal && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
          <ShieldAlert className="w-5 h-5 text-[#FF2A85] shrink-0" />
          <span>
            <strong>Thông báo:</strong> Bạn không có quyền truy cập khu vực {forbiddenPortal}.
          </span>
        </div>
      )}

      {/* HEADER BANNER */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#8B5CF6]/40 space-y-6 min-w-0 max-w-full">
        <div className="flex flex-wrap items-start justify-between gap-4 min-w-0">
          <div className="space-y-2 min-w-0 max-w-full">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-[#8B5CF6]/20 text-purple-300 border border-[#8B5CF6]/40 max-w-full">
              <Sparkles className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
              <span className="truncate">KHÔNG GIAN GIẢNG DẠY • CHEMVERSE VN</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white break-words">
              Phòng Nghiên Cứu Giảng Dạy &amp; AI Soạn Đề — {data?.user.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 break-words">
              Tài khoản giáo viên: <strong className="text-purple-300 break-all">{data?.user.email}</strong> • Chuyên môn:{" "}
              <strong className="text-[#00F5D4]">Hóa học THPT (GDPT 2018)</strong>
            </p>
          </div>

          <div className="w-full sm:w-auto max-w-full min-w-0 overflow-x-auto px-4 py-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs font-mono">
            <div className="text-[#00F5D4] font-bold mb-1">Phương trình &amp; Danh pháp IUPAC 2018:</div>
            <div className="overflow-x-auto max-w-full">
              <ChemFormula content="$\ce{CH3COOC6H5 + 2NaOH ->[t^\circ] CH3COONa + C6H5ONa + H2O}$" />
            </div>
          </div>
        </div>

        {/* QUICK NAVIGATION TO DEDICATED TEACHER STUDIO ROUTES */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80">
          <Link
            href="/teacher/exams/create"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold transition"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Studio Tạo Đề Thi</span>
          </Link>
          <Link
            href="/teacher/questions"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-300 text-xs font-bold transition"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>Biên Tập &amp; Ngân Hàng Câu Hỏi</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold transition"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Học Liệu &amp; Bài Giảng GDPT 2018</span>
          </Link>
        </div>

        {/* TOP STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#00F5D4]/30 flex items-center gap-4">
            <Users className="w-8 h-8 text-[#00F5D4]" />
            <div>
              <div className="text-xs text-slate-400">Học sinh THPT trong lớp</div>
              <div className="text-2xl font-black text-white">{analytics?.overview.uniqueStudents || data?.stats.studentCount || 0}</div>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#8B5CF6]/30 flex items-center gap-4">
            <FileSpreadsheet className="w-8 h-8 text-purple-400" />
            <div>
              <div className="text-xs text-slate-400">Số bài thi đã nộp</div>
              <div className="text-2xl font-black text-white">{analytics?.overview.totalSubmissions || 0}</div>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#F59E0B]/30 flex items-center gap-4">
            <Award className="w-8 h-8 text-[#F59E0B]" />
            <div>
              <div className="text-xs text-slate-400">Điểm trung bình cả lớp</div>
              <div className="text-2xl font-black text-white">{analytics?.overview.averageScore.toFixed(2) || "0.00"} <span className="text-xs text-slate-400">/ 10</span></div>
            </div>
          </div>
        </div>

        {/* TABS SWITCHER */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80 overflow-x-auto 2xl:flex-wrap scrollbar-none">
          <button
            onClick={() => setActiveTab("OVERVIEW")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "OVERVIEW"
                ? "bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <Activity className="w-4 h-4 shrink-0 text-[#00F5D4]" />
            <span>Bảng Điều Khiển &amp; Bài Nộp</span>
          </button>

          <button
            onClick={() => setActiveTab("CLASSROOMS")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "CLASSROOMS"
                ? "bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <GraduationCap
              className={`w-4 h-4 shrink-0 ${
                activeTab === "CLASSROOMS" ? "text-slate-950" : "text-purple-400"
              }`}
            />
            <span>Quản Lý Lớp Học Trực Tuyến</span>
          </button>

          <button
            onClick={() => setActiveTab("AI_GENERATOR")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "AI_GENERATOR"
                ? "bg-[#00F5D4] text-slate-950 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <Sparkles
              className={`w-4 h-4 shrink-0 ${
                activeTab === "AI_GENERATOR" ? "text-slate-950" : "text-amber-400"
              }`}
            />
            <span>Soạn Đề &amp; Tạo Đề AI</span>
          </button>

          <button
            onClick={() => setActiveTab("UPLOAD_EXAM")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "UPLOAD_EXAM"
                ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <UploadCloud className="w-4 h-4 shrink-0 text-emerald-300" />
            <span>Tải Lên File Đề Thi (Word/PDF)</span>
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black uppercase shrink-0">
              Mới
            </span>
          </button>

          <button
            onClick={() => setActiveTab("HEATMAP")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "HEATMAP"
                ? "bg-[#FF2A85] text-white border-[#FF2A85] shadow-lg shadow-[#FF2A85]/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <Flame className="w-4 h-4 shrink-0 text-amber-300" />
            <span>Bản Đồ Nhiệt Lỗ Hổng Kiến Thức</span>
          </button>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* TAB 0: QUẢN LÝ LỚP HỌC TRỰC TUYẾN (CLASSROOM MANAGEMENT)             */}
      {/* ==================================================================== */}
      {activeTab === "CLASSROOMS" && (
        <div className="animate-fadeIn">
          <TeacherClassroomManager />
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: BẢN ĐỒ NHIỆT LỖ HỔNG KIẾN THỨC LỚP HỌC                       */}
      {/* ==================================================================== */}
      {activeTab === "HEATMAP" && (
        <div className="space-y-8 animate-fadeIn">
          {/* FILTER TOOLBAR */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="text-xs font-bold text-slate-300">Lọc theo khối lớp:</span>
              <button
                onClick={() => setFilterGrade(undefined)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === undefined ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Tất cả khối
              </button>
              <button
                onClick={() => setFilterGrade(12)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === 12 ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Lớp 12
              </button>
              <button
                onClick={() => setFilterGrade(11)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === 11 ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Lớp 11
              </button>
              <button
                onClick={() => setFilterGrade(10)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === 10 ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Lớp 10
              </button>
            </div>

            <button
              onClick={() => fetchAnalytics(filterGrade)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] ${loadingAnalytics ? "animate-spin" : ""}`} />
              <span>Cập nhật dữ liệu</span>
            </button>
          </div>

          {/* TRỢ LÝ AI CỐ VẤN SƯ PHẠM & PHÂN TÍCH LỚP */}
          <section className="rounded-2xl bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-indigo-950/40 border border-[#00F5D4]/30 overflow-hidden shadow-lg shadow-cyan-950/20">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-slate-950/40">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    Trợ Lý AI Cố Vấn Sư Phạm & Phân Tích Lớp
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {filterGrade ? `Khối ${filterGrade}` : "Tất cả khối"}
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Truy vấn trực tiếp dữ liệu lớp học, phổ điểm và lỗ hổng kiến thức thực tế
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {heatmapAiMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeatmapAiConversationId(null);
                      setHeatmapAiMessages([]);
                      setHeatmapAiError(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700 flex items-center gap-1 cursor-pointer"
                    title="Bắt đầu cuộc trò chuyện mới"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Cuộc trò chuyện mới</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setHeatmapAiOpen((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer"
                >
                  {heatmapAiOpen ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Thu gọn</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Mở trợ lý</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {heatmapAiOpen && (
              <div className="p-4 space-y-3">
                {/* 3 nút gợi ý 1-click */}
                <div className="flex flex-wrap gap-2">
                  {HEATMAP_AI_QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={heatmapAiLoading}
                      onClick={() => handleSendHeatmapAi(q)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-[#00F5D4]/15 hover:border-[#00F5D4]/50 hover:text-[#00F5D4] border border-slate-700 text-xs text-slate-200 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 text-left"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>

                {/* Khung hội thoại */}
                {heatmapAiMessages.length > 0 && (
                  <div className="max-h-80 overflow-y-auto space-y-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                    {heatmapAiMessages.map((msg) => {
                      const isUser = msg.sender === "user";
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                              isUser
                                ? "bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-cyan-100"
                                : "bg-slate-900/95 border border-slate-800 text-slate-200"
                            }`}
                          >
                            {isUser ? (
                              <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                            ) : (
                              <div className="space-y-2">
                                <ChemFormula
                                  content={msg.content}
                                  className="text-xs text-slate-200 leading-relaxed"
                                />
                                {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1 pt-1">
                                    <span className="text-[10px] text-slate-500">Đã tra cứu:</span>
                                    {msg.toolsUsed.map((t, i) => (
                                      <span
                                        key={`${t}-${i}`}
                                        className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400 border border-slate-700"
                                      >
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {msg.actions && msg.actions.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-800/80">
                                    {msg.actions.map((act, idx) => (
                                      <Link
                                        key={`${act.href}-${idx}`}
                                        href={act.href}
                                        className="px-2.5 py-1 rounded-full bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-semibold flex items-center gap-1 transition"
                                      >
                                        <span>{act.label}</span>
                                        <ExternalLink className="w-3 h-3" />
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {heatmapAiLoading && (
                      <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F5D4]" />
                        <span>Trợ lý AI đang tổng hợp số liệu lớp học...</span>
                      </div>
                    )}
                  </div>
                )}

                {heatmapAiLoading && heatmapAiMessages.length === 0 && (
                  <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F5D4]" />
                    <span>Trợ lý AI đang tổng hợp số liệu lớp học...</span>
                  </div>
                )}

                {heatmapAiError && (
                  <div className="px-3 py-2 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
                    {heatmapAiError}
                  </div>
                )}

                {/* Ô chat input ngắn */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendHeatmapAi();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={heatmapAiInput}
                    onChange={(e) => setHeatmapAiInput(e.target.value)}
                    placeholder="Hỏi trợ lý AI về lỗ hổng kiến thức, học sinh yếu hoặc kế hoạch ôn tập..."
                    disabled={heatmapAiLoading}
                    className="flex-1 min-w-0 h-9 px-3.5 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-[#00F5D4] focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={heatmapAiLoading || !heatmapAiInput.trim()}
                    className="h-9 px-4 rounded-xl bg-[#00F5D4] hover:bg-[#00e0c2] disabled:opacity-50 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition shrink-0 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>Hỏi AI</span>
                  </button>
                </form>
              </div>
            )}
          </section>

          {/* 4 NGUYÊN NHÂN LỖ HỔNG LỚN (MISCONCEPTION CATEGORIES) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-purple-400 shrink-0" />
                Phân Loại 4 Nhóm Lỗ Hổng Kiến Thức Cả Lớp
              </h2>
              <span className="text-xs text-slate-400">Tổng hợp từ tất cả các bài làm của học sinh</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {analytics?.misconceptionDistribution.map((cat) => {
                const colorBorder =
                  cat.category === "LAB_PRACTICAL"
                    ? "border-[#FF2A85]/50 bg-rose-950/20"
                    : cat.category === "IUPAC_NOMENCLATURE"
                    ? "border-[#00F5D4]/50 bg-cyan-950/20"
                    : cat.category === "CONSERVATION_FORMULA"
                    ? "border-purple-500/50 bg-purple-950/20"
                    : "border-amber-500/50 bg-amber-950/20";

                const badgeColor =
                  cat.category === "LAB_PRACTICAL"
                    ? "text-[#FF2A85]"
                    : cat.category === "IUPAC_NOMENCLATURE"
                    ? "text-[#00F5D4]"
                    : cat.category === "CONSERVATION_FORMULA"
                    ? "text-purple-400"
                    : "text-amber-400";

                return (
                  <div key={cat.category} className={`p-4 rounded-2xl border ${colorBorder} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${badgeColor}`}>
                        {cat.label}
                      </span>
                      <span className="text-xl font-black text-white">{cat.percentage}%</span>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 to-[#FF2A85]"
                        style={{ width: `${Math.min(100, cat.percentage)}%` }}
                      />
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed">{cat.description}</p>

                    <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 text-[10px] text-slate-300">
                      <strong className="text-amber-400 block mb-0.5">Khuyến nghị sư phạm:</strong>
                      {cat.classroomAction}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* BẢN ĐỒ NHIỆT THEO CHUYÊN ĐỀ (TOPIC HEATMAP) */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#00F5D4] shrink-0" />
              Bản Đồ Nhiệt Theo Chuyên Đề (Topic Risk Heatmap)
            </h2>

            {!analytics?.topicHeatmap || analytics.topicHeatmap.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                Chưa có dữ liệu bài làm theo chuyên đề cho khối lớp này. Hãy giao đề kiểm tra để hệ thống tổng hợp bản đồ nhiệt.
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analytics.topicHeatmap.map((t) => {
                const isCritical = t.riskLevel === "CRITICAL";
                const isWarning = t.riskLevel === "WARNING";

                const badgeBg = isCritical
                  ? "bg-rose-500/20 text-[#FF2A85] border-rose-500/40"
                  : isWarning
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                  : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";

                return (
                  <div
                    key={t.topicId}
                    className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-slate-950 text-base shadow-md shrink-0"
                          style={{ backgroundColor: t.colorAccent || "#00F5D4" }}
                        >
                          L{t.grade}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-mono text-slate-400 truncate">Lớp {t.grade} • {t.topicCode}</div>
                          <div className="text-sm font-bold text-white line-clamp-1">{t.topicTitle}</div>
                        </div>
                      </div>

                      <span className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeBg}`}>
                        {t.riskLevel === "CRITICAL" ? "BÁO ĐỘNG" : t.riskLevel === "WARNING" ? "CẦN LƯU Ý" : "AN TOÀN"}
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400">Tỷ lệ sai của lớp:</span>
                        <span className="font-bold text-rose-400">{t.errorRate}%</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCritical ? "bg-[#FF2A85]" : isWarning ? "bg-amber-400" : "bg-[#00F5D4]"
                          }`}
                          style={{ width: `${t.errorRate}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-xs text-slate-300">
                      <span className="text-slate-400">Lỗi chủ yếu: </span>
                      <strong className="text-purple-300">{t.dominantMisconceptionLabel}</strong>
                    </div>

                    <div className="text-[11px] p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-300">
                      💡 {t.pedagogicalSuggestion}
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </section>

          {/* BẢN ĐỒ NHIỆT TỪNG MỆNH ĐỀ (a, b, c, d) CỦA CÂU ĐÚNG/SAI */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#FF2A85] shrink-0" />
                  Bản Đồ Nhiệt Từng Mệnh Đề (a, b, c, d) Trong Câu Đúng/Sai
                </h2>
                <p className="text-xs text-slate-400">
                  Xác định chính xác từng phát biểu học sinh đang có tỷ lệ sai cao nhất và chỉ rõ bẫy lý thuyết
                </p>
              </div>
              <span className="text-xs font-mono text-purple-300 shrink-0">
                Phân tích {analytics?.statementHeatmap.length || 0} mệnh đề
              </span>
            </div>

            {!analytics?.statementHeatmap || analytics.statementHeatmap.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                Chưa có dữ liệu phân tích mệnh đề Đúng/Sai từ bài nộp của học sinh.
              </div>
            ) : (
            <div className="space-y-3">
              {analytics.statementHeatmap.slice(0, 12).map((st) => {
                const isHigh = st.severity === "HIGH";
                const isMed = st.severity === "MEDIUM";

                return (
                  <div
                    key={`${st.questionId}-${st.statementKey}`}
                    className={`p-4 rounded-2xl border transition ${
                      isHigh
                        ? "bg-rose-950/15 border-[#FF2A85]/50"
                        : isMed
                        ? "bg-amber-950/15 border-amber-500/40"
                        : "bg-slate-900/60 border-slate-800"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-slate-800 text-white whitespace-nowrap">
                          Câu {st.questionNumber}{st.statementKey})
                        </span>
                        <span className="text-xs text-slate-400 font-mono whitespace-nowrap">[{st.examCode}]</span>
                        <span className="text-xs text-purple-300">{st.topicTitle}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                            st.isTrue ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                          }`}
                        >
                          Đáp án đúng: {st.isTrue ? "ĐÚNG" : "SAI"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">Tỷ lệ học sinh sai:</span>
                        <span
                          className={`text-sm font-mono font-black ${
                            isHigh ? "text-[#FF2A85]" : isMed ? "text-amber-400" : "text-[#00F5D4]"
                          }`}
                        >
                          {st.errorRate}%
                        </span>
                      </div>
                    </div>

                    <div className="text-xs sm:text-sm text-slate-200 mb-3">
                      <ChemFormula content={st.statementText} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
                        <span className="text-rose-400 font-bold flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Phân tích bẫy đề thi:
                        </span>
                        <p className="text-slate-300 text-[11px] leading-relaxed">{st.trapExplanation}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
                        <span className="text-[#00F5D4] font-bold flex items-center gap-1.5">
                          <TrendingUp className="w-3.5 h-3.5" />
                          Giải pháp giảng dạy:
                        </span>
                        <p className="text-slate-300 text-[11px] leading-relaxed">{st.pedagogicalAction}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </section>

          {/* DANH SÁCH HỌC SINH CẦN LƯU Ý (AT RISK STUDENTS) */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Học Sinh Cần Phụ Đạo &amp; Bổ Trợ Kiến Thức (Điểm &lt; 6.5)</span>
            </h2>

            {!analytics?.atRiskStudents || analytics.atRiskStudents.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                Chưa có học sinh nào nằm trong nhóm nguy cơ (Điểm &lt; 6.5) hoặc lớp chưa có bài nộp.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full min-w-[640px] text-left text-xs bg-slate-900/80 overflow-hidden">
                  <thead className="text-slate-400 border-b border-slate-800 bg-slate-950/60">
                    <tr>
                      <th className="px-3 py-3 whitespace-nowrap">Học sinh</th>
                      <th className="px-3 py-3 whitespace-nowrap">Điểm gần nhất</th>
                      <th className="px-3 py-3 whitespace-nowrap">Chuyên đề yếu nhất</th>
                      <th className="px-3 py-3 whitespace-nowrap">Nguyên nhân sai chính</th>
                      <th className="px-3 py-3">Gợi ý hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {analytics.atRiskStudents.map((st) => (
                      <tr key={st.userId} className="text-slate-200">
                        <td className="px-3 py-3">
                          <div className="font-bold text-white">{st.fullName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{st.email}</div>
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-[#FF2A85] whitespace-nowrap">{st.latestScore.toFixed(2)}</td>
                        <td className="px-3 py-3 text-purple-300">{st.weakestTopics.join(", ")}</td>
                        <td className="px-3 py-3 text-amber-300">{st.primaryMisconception}</td>
                        <td className="px-3 py-3 text-slate-300 text-[11px]">{st.recommendedReview}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: AI SINH ĐỀ THI CHUẨN MA TRẬN 2025                             */}
      {/* ==================================================================== */}
      {activeTab === "AI_GENERATOR" && (
        <div className="space-y-8 animate-fadeIn">
          {/* CONFIGURATION STUDIO */}
          <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/40 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white flex items-center gap-2.5">
                  <Sparkles className="w-6 h-6 text-[#00F5D4] shrink-0" />
                  AI Exam Generator Studio (Chuẩn Ma Trận 2025)
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Khởi tạo bộ câu hỏi khảo thí 3 phần: Trắc nghiệm 4 lựa chọn, Đúng/Sai chùm 4 mệnh đề cài cắm bẫy, và Trả lời ngắn điền số.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30 shrink-0 whitespace-nowrap">
                100% IUPAC GDPT 2018
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              {/* CỘT 1: KHỐI LỚP & CHUYÊN ĐỀ */}
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-2">1. Khối Lớp:</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[12, 11, 10].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleChangeGenGrade(g)}
                        className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          genGrade === g
                            ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                            : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700"
                        }`}
                      >
                        Lớp {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-2">2. Chuyên Đề Trọng Tâm:</label>
                  <select
                    value={genTopic}
                    onChange={(e) => setGenTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#00F5D4]"
                  >
                    {(AI_TOPICS_BY_GRADE[genGrade] || []).map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 mb-1.5 flex flex-wrap items-center justify-between gap-1">
                    <span>3. Tên Đề Thi Tùy Chọn:</span>
                    <span className="text-[10px] text-[#00F5D4] font-normal">Dễ nhận biết khi giao bài</span>
                  </label>
                  <input
                    type="text"
                    value={genCustomTitle}
                    onChange={(e) => setGenCustomTitle(e.target.value)}
                    placeholder={`VD: Kiểm tra 15 phút Ester - Lớp ${genGrade}A1`}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="autoSave"
                    checked={autoSaveToDb}
                    onChange={(e) => setAutoSaveToDb(e.target.checked)}
                    className="rounded border-slate-700 text-[#00F5D4] focus:ring-0"
                  />
                  <label htmlFor="autoSave" className="text-xs text-slate-300 cursor-pointer">
                    Lưu trực tiếp vào CSDL đề thi sau khi sinh
                  </label>
                </div>
              </div>

              {/* CỘT 2: SỐ LƯỢNG CÂU HỎI 3 PHẦN */}
              <div className="space-y-4">
                <label className="text-xs font-bold text-slate-300 block">4. Số Lượng Câu Hỏi Từng Phần:</label>

                <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Phần I (Trắc nghiệm 4 lựa chọn):</span>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={genP1Count}
                      onChange={(e) => setGenP1Count(Number(e.target.value))}
                      className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-[#00F5D4]"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Phần II (Đúng/Sai chùm 4 ý):</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={genP2Count}
                      onChange={(e) => setGenP2Count(Number(e.target.value))}
                      className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-[#FF2A85]"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Phần III (Trả lời ngắn điền số):</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={genP3Count}
                      onChange={(e) => setGenP3Count(Number(e.target.value))}
                      className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-amber-400"
                    />
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-white">
                    <span>Tổng số câu hỏi:</span>
                    <span className="text-[#00F5D4]">{genP1Count + genP2Count + genP3Count} câu</span>
                  </div>
                </div>
              </div>

              {/* CỘT 3: TỶ LỆ MỨC ĐỘ NHẬN THỨC */}
              <div className="space-y-4">
                <label className="text-xs font-bold text-slate-300 block">5. Tỷ Lệ Mức Độ Nhận Thức (%):</label>

                <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800 text-xs">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Nhận biết:</span>
                      <span className="font-mono font-bold text-emerald-400">{ratioNhanBiet}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={ratioNhanBiet}
                      onChange={(e) => handleCognitiveRatioChange("nhanBiet", Number(e.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Thông hiểu:</span>
                      <span className="font-mono font-bold text-[#00F5D4]">{ratioThongHieu}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={ratioThongHieu}
                      onChange={(e) => handleCognitiveRatioChange("thongHieu", Number(e.target.value))}
                      className="w-full accent-[#00F5D4]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Vận dụng &amp; Vận dụng cao:</span>
                      <span className="font-mono font-bold text-[#FF2A85]">{ratioVanDung}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={ratioVanDung}
                      onChange={(e) => handleCognitiveRatioChange("vanDung", Number(e.target.value))}
                      className="w-full accent-[#FF2A85]"
                    />
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex justify-between items-center font-bold text-white">
                    <span className="text-slate-300">Phân bổ ma trận</span>
                    <span className="text-[#00F5D4] font-mono">
                      Tổng tỷ lệ: {ratioNhanBiet + ratioThongHieu + ratioVanDung}% / 100%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION BUTTON */}
            <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#00F5D4]" />
                <span>Cơ chế Smart Fallback Bank đảm bảo 100% hoạt động mượt mà không bao giờ gián đoạn.</span>
              </div>

              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerateExam}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 hover:brightness-110 text-slate-950 text-sm font-black shadow-lg shadow-[#00F5D4]/20 transition cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang Tạo Đề Thi Bằng AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Khởi Tạo Đề Thi Chuẩn Ma Trận 2025</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* KẾT QUẢ ĐỀ THI VỪA SINH */}
          {generatedExam && (
            <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30">
                      {generatedExam.isAiGenerated ? `AI Model: ${generatedExam.aiModel}` : "SMART FALLBACK BANK"}
                    </span>
                    {generatedExam.savedExam && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        ĐÃ LƯU CSDL: {generatedExam.savedExam.code}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 mt-1">
                    <h3 className="text-xl font-bold text-white">{generatedExam.title}</h3>
                    {generatedExam.savedExam && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/teacher/questions?examId=${generatedExam.savedExam.id}`}
                          className="px-2.5 py-1 rounded-lg bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 text-xs font-semibold text-purple-200 border border-[#8B5CF6]/40 transition flex items-center gap-1 whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5 shrink-0" />
                          <span>Biên tập câu hỏi</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingExam({
                              id: generatedExam.savedExam!.id,
                              title: generatedExam.title,
                              description: generatedExam.description || "",
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-[#00F5D4] border border-slate-700 transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          title="Đổi tên đề thi này"
                        >
                          <Pencil className="w-3.5 h-3.5 shrink-0" />
                          <span>Đổi tên đề</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{generatedExam.description}</p>
                </div>

                {/* FILTER PARTS */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                  <button
                    onClick={() => setExamPartFilter(0)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                      examPartFilter === 0 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Tất cả ({generatedExam.questions.length})
                  </button>
                  <button
                    onClick={() => setExamPartFilter(1)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                      examPartFilter === 1 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Phần I ({generatedExam.stats.part1Count})
                  </button>
                  <button
                    onClick={() => setExamPartFilter(2)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                      examPartFilter === 2 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Phần II ({generatedExam.stats.part2Count})
                  </button>
                  <button
                    onClick={() => setExamPartFilter(3)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                      examPartFilter === 3 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Phần III ({generatedExam.stats.part3Count})
                  </button>
                </div>
              </div>

              {/* LIST QUESTIONS */}
              <div className="space-y-4">
                {generatedExam.questions
                  .filter((q) => (examPartFilter === 0 ? true : q.partNumber === examPartFilter))
                  .map((q) => (
                    <div
                      key={q.orderIndex}
                      className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-800 text-white whitespace-nowrap">
                            Câu {q.orderIndex} (Phần {q.partNumber})
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            [{COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}]
                          </span>
                        </div>
                        {q.misconceptionCategory && (
                          <span className="text-[10px] font-mono text-purple-300 bg-purple-950/40 px-2 py-0.5 rounded border border-purple-800/40">
                            Lỗ hổng: {q.misconceptionCategory}
                          </span>
                        )}
                      </div>

                      {/* STEM */}
                      <div className="text-sm text-slate-200 overflow-x-auto max-w-full break-words">
                        <ChemFormula content={q.stem} />
                      </div>

                      {/* PART 1 OPTIONS */}
                      {q.partNumber === 1 && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {Object.entries(q.options).map(([optKey, optText]) => (
                            <div
                              key={optKey}
                              className={`p-2.5 rounded-xl border flex items-center gap-2 min-w-0 max-w-full overflow-x-auto break-words ${
                                q.correctOption === optKey
                                  ? "bg-emerald-950/30 border-emerald-500/60 text-emerald-200 font-bold"
                                  : "bg-slate-950/60 border-slate-800 text-slate-300"
                              }`}
                            >
                              <span className="font-mono font-bold text-[#00F5D4] shrink-0">{optKey}.</span>
                              <ChemFormula content={String(optText)} />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* PART 2 STATEMENTS */}
                      {q.partNumber === 2 && q.statements && (
                        <div className="space-y-2 text-xs">
                          {q.statements.map((st: any) => (
                            <div
                              key={st.key}
                              className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5 min-w-0 max-w-full"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-purple-300">Mệnh đề {st.key})</span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    st.isTrue ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                                  }`}
                                >
                                  {st.isTrue ? "ĐÚNG" : "SAI"}
                                </span>
                              </div>
                              <div className="text-slate-200 overflow-x-auto max-w-full break-words">
                                <ChemFormula content={st.text} />
                              </div>
                              {st.trapExplanation && (
                                <div className="text-[11px] text-amber-300/90 pt-1 border-t border-slate-800/60 overflow-x-auto max-w-full break-words">
                                  ⚠️ <strong>Từ khóa bẫy:</strong>{" "}
                                  <ChemFormula content={st.trapExplanation} />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* PART 3 SHORT ANSWER */}
                      {q.partNumber === 3 && (
                        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs flex items-center justify-between">
                          <span className="text-slate-400">Đáp số chuẩn (điền số):</span>
                          <span className="text-base font-mono font-black text-[#00F5D4]">
                            {q.shortAnswerValue} {q.shortAnswerUnit}
                          </span>
                        </div>
                      )}

                      {/* EXPLANATION & CONSERVATION METHOD */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/80 text-xs space-y-1.5 overflow-x-auto max-w-full break-words">
                        <div className="text-[#00F5D4] font-bold">Lời giải chi tiết &amp; Phương pháp Bảo toàn:</div>
                        <div className="text-slate-300 text-[11px] overflow-x-auto max-w-full break-words">
                          <ChemFormula content={q.explanation} />
                        </div>
                        {q.conservationMethod && (
                          <div className="text-purple-300 text-[11px] pt-1 border-t border-slate-800 overflow-x-auto max-w-full break-words">
                            ⚛️ <strong>Định luật Bảo toàn áp dụng:</strong>{" "}
                            <ChemFormula content={q.conservationMethod} />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: BẢNG PHỔ ĐIỂM & KẾT QUẢ BÀI NỘP CỦA HỌC SINH                 */}
      {/* ==================================================================== */}
      {activeTab === "OVERVIEW" && (
        <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#F59E0B] shrink-0" />
              Kết Quả Bài Làm Mới Nhất Của Học Sinh (Chấm Lũy Tiến Đúng/Sai)
            </h2>
            <span className="text-xs text-slate-400">Hiển thị {data?.recentSubmissions.length || 0} bài nộp gần đây</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-3 py-2.5 whitespace-nowrap">Học sinh</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Mã đề</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Phần I (4.5đ)</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Phần II (4.0đ)</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Phần III (1.5đ)</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Tổng điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(!data?.recentSubmissions || data.recentSubmissions.length === 0) ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-10 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="w-8 h-8 text-slate-500 opacity-60" />
                        <span className="font-bold text-slate-300 text-sm">Chưa có bài thi nào được nộp</span>
                        <span className="text-slate-400 text-xs max-w-md">
                          Khi học sinh trong lớp học của bạn làm đề thi hoặc bài tập trực tuyến, bảng kết quả điểm số và phân tích sẽ xuất hiện tại đây.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.recentSubmissions.map((sub) => (
                    <tr key={sub.id} className="text-slate-200">
                      <td className="px-3 py-3">
                        <div className="font-bold">{sub.user.fullName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{sub.user.email}</div>
                      </td>
                      <td className="px-3 py-3 font-mono text-[#00F5D4] whitespace-nowrap">{sub.exam.code}</td>
                      <td className="px-3 py-3 font-mono whitespace-nowrap">{sub.part1Score.toFixed(2)}</td>
                      <td className="px-3 py-3 font-mono whitespace-nowrap">{sub.part2Score.toFixed(2)}</td>
                      <td className="px-3 py-3 font-mono whitespace-nowrap">{sub.part3Score.toFixed(2)}</td>
                      <td className="px-3 py-3 font-mono font-black text-emerald-400 text-sm whitespace-nowrap">
                        {sub.totalScore.toFixed(2)} / 10
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: TẢI LÊN FILE ĐỀ THI & XUẤT BẢN ĐỀ THI CHO HỌC SINH LÀM ONLINE */}
      {/* ==================================================================== */}
      {activeTab === "UPLOAD_EXAM" && (
        <div className="space-y-8 animate-fadeIn">
          {/* Banner thông báo khi vừa xuất bản thành công */}
          {publishedExamResult && (
            <div className="p-6 rounded-3xl bg-emerald-500/15 border-2 border-emerald-500/50 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-1" />
                  <div>
                    <h3 className="text-lg font-black text-white">
                      🎉 Xuất Bản Đề Thi Thành Công Cho Học Sinh!
                    </h3>
                    <p className="text-xs text-slate-300 mt-1">
                      Đề thi <strong>{publishedExamResult.title}</strong> (Mã đề:{" "}
                      <span className="font-mono text-[#00F5D4] font-bold">
                        {publishedExamResult.code}
                      </span>
                      ) gồm <strong>{publishedExamResult.questionCount} câu hỏi</strong> đã được mở trên hệ thống. Học sinh có thể làm online ngay.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyShareLink(publishedExamResult.id)}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Đã copy link!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#00F5D4]" />
                        <span>Copy Link Cho Học Sinh</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`/student/exam/${publishedExamResult.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 text-xs font-black transition flex items-center gap-1.5 shadow"
                  >
                    <span>Làm thử đề thi</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* KHỐI 1: FORM TẢI LÊN & CÀI ĐẶT ĐỀ THI */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-6">
              <section className="lab-glass-card rounded-3xl p-6 border border-emerald-500/35 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <UploadCloud className="w-5 h-5" />
                    <span>Nạp File Hoặc Dán Nội Dung</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="text-[11px] text-[#00F5D4] hover:underline font-semibold cursor-pointer"
                  >
                    + Nạp đề mẫu chuẩn Bộ GD
                  </button>
                </div>

                {/* File Upload Box */}
                <div className="relative border-2 border-dashed border-slate-700 hover:border-emerald-500/70 rounded-2xl p-6 text-center transition bg-slate-950/60 group">
                  <input
                    type="file"
                    accept=".txt,.json,.docx,.doc,.pdf"
                    onChange={handleFileUpload}
                    disabled={isExtractingFile}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
                  />
                  {isExtractingFile ? (
                    <div className="space-y-2 py-2">
                      <RefreshCw className="w-8 h-8 mx-auto text-[#00F5D4] animate-spin" />
                      <div className="text-xs font-bold text-[#00F5D4]">
                        Đang đọc và trích xuất nội dung file {uploadFileName}...
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Xử lý an toàn trên máy chủ, không làm treo trình duyệt
                      </div>
                    </div>
                  ) : (
                    <>
                      <FileUp className="w-10 h-10 mx-auto text-emerald-400 group-hover:scale-110 transition" />
                      <div className="text-xs font-bold text-white mt-2">
                        {uploadFileName ? (
                          <span className="text-emerald-400">{uploadFileName}</span>
                        ) : (
                          "Kéo thả hoặc bấm để chọn file đề thi"
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Hỗ trợ định dạng: <strong>.docx</strong>, <strong>.pdf</strong>, <strong>.txt</strong>, <strong>.json</strong>
                      </div>
                    </>
                  )}
                </div>

                {/* Banner thông báo kết quả nạp / phân tích */}
                {parseBanner && (
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2.5 animate-fadeIn">
                    <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="flex-1 font-medium">{parseBanner}</div>
                  </div>
                )}

                {parseWarnings.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Cảnh báo thiếu đáp án ({parseWarnings.length} mục cần kiểm tra):</span>
                    </div>
                    <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-200/90 max-h-28 overflow-y-auto">
                      {parseWarnings.slice(0, 8).map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                      {parseWarnings.length > 8 && (
                        <li>...và {parseWarnings.length - 8} cảnh báo khác.</li>
                      )}
                    </ul>
                  </div>
                )}

                {/* Textarea nhập liệu */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>
                      Nội dung văn bản đề thi{" "}
                      {uploadRawText.length > 0 && (
                        <span className="text-slate-400 font-normal">
                          ({uploadRawText.length.toLocaleString()} ký tự)
                        </span>
                      )}
                      :
                    </span>
                    {uploadRawText.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setUploadRawText("");
                          setUploadFileName("");
                          setParseBanner(null);
                        }}
                        className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                      >
                        Xóa nội dung
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={8}
                    value={uploadRawText}
                    onChange={(e) => setUploadRawText(e.target.value)}
                    placeholder="Dán nội dung đề thi (Ví dụ: Câu 1: ... A. ... B. ... C. ... D. ... Đáp án: A)..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-emerald-400"
                  />
                </div>

                {/* Nút bấm Phân tích */}
                <button
                  type="button"
                  disabled={isParsing || !uploadRawText.trim()}
                  onClick={handleParseExam}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {isParsing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang phân tích cấu trúc đề thi bằng AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-purple-950" />
                      <span>Phân Tích Cấu Trúc Đề Thi Bằng AI</span>
                    </>
                  )}
                </button>
              </section>

              {/* Thông tin xuất bản */}
              <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#00F5D4]" />
                  <span>Cài Đặt Đề Thi Cho Học Sinh</span>
                </h3>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Tiêu đề đề thi</label>
                  <input
                    type="text"
                    required
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">Khối lớp</label>
                    <select
                      value={uploadGrade}
                      onChange={(e) => setUploadGrade(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                    >
                      <option value={10}>Lớp 10 (GDPT 2018)</option>
                      <option value={11}>Lớp 11 (GDPT 2018)</option>
                      <option value={12}>Lớp 12 (Ôn THPT 2025)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">Thời gian (phút)</label>
                    <input
                      type="number"
                      min={10}
                      max={180}
                      value={uploadDuration}
                      onChange={(e) => setUploadDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Bộ sách giáo khoa</label>
                  <select
                    value={uploadSeries}
                    onChange={(e) => setUploadSeries(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="KNTT">Kết nối tri thức (KNTT)</option>
                    <option value="CTST">Chân trời sáng tạo (CTST)</option>
                    <option value="CD">Cánh diều (CD)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Mô tả hướng dẫn làm bài</label>
                  <textarea
                    rows={2}
                    value={uploadDesc}
                    onChange={(e) => setUploadDesc(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <button
                  type="button"
                  disabled={isPublishing || parsedQuestions.length === 0}
                  onClick={handlePublishExam}
                  className="w-full py-3 rounded-2xl bg-[#00F5D4] hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg shadow-[#00F5D4]/25 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {isPublishing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang xuất bản đề thi online...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Xuất Bản Đề Thi Cho Học Sinh Làm Online ({parsedQuestions.length} câu)</span>
                    </>
                  )}
                </button>
              </section>
            </div>

            {/* KHỐI 2: XEM TRƯỚC DANH SÁCH CÂU HỎI ĐÃ TRÍCH XUẤT */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>Xem Trước Câu Hỏi ({parsedQuestions.length} câu)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Hệ thống tự động phân loại chuẩn 3 phần theo định dạng đề thi Tốt nghiệp THPT 2025.
                  </p>
                </div>
              </div>

              {parsedQuestions.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs space-y-3">
                  <UploadCloud className="w-10 h-10 mx-auto text-slate-600" />
                  <p>
                    Chưa có câu hỏi nào. Vui lòng nạp file hoặc dán nội dung rồi bấm{" "}
                    <strong className="text-[#00F5D4]">"Phân Tích Cấu Trúc Đề Thi Bằng AI"</strong> hoặc{" "}
                    <button type="button" onClick={handleLoadSample} className="text-[#00F5D4] underline font-bold cursor-pointer">nạp đề mẫu</button>.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[750px] overflow-y-auto pr-1">
                  {parsedQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
                        <span className="font-bold text-white flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono text-[11px] whitespace-nowrap">
                            Câu {q.orderIndex || idx + 1}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-300">
                            {q.partNumber === 1
                              ? "Phần I: Trắc nghiệm 4 lựa chọn"
                              : q.partNumber === 2
                              ? "Phần II: Trắc nghiệm Đúng/Sai"
                              : "Phần III: Trả lời ngắn điền số"}
                          </span>
                        </span>
                        <span className="text-[11px] text-purple-400 font-semibold whitespace-nowrap">
                          {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}
                        </span>
                      </div>

                      <div className="text-slate-200 text-xs leading-relaxed font-medium overflow-x-auto max-w-full break-words">
                        <ChemFormula content={q.stem} />
                      </div>

                      {q.missingAnswerKey && (
                        <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[11px] text-amber-300 font-semibold">
                          ⚠️ Chưa tìm thấy đáp án chuẩn trong file nguồn — kiểm tra lại trước hoặc sau khi xuất bản.
                        </div>
                      )}

                      {/* Options Phần I */}
                      {q.partNumber === 1 && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {Object.entries(q.options).map(([optKey, optText]) => (
                            <div
                              key={optKey}
                              className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                                q.correctOption === optKey
                                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200 font-bold"
                                  : "bg-slate-950/60 border-slate-800 text-slate-300"
                              }`}
                            >
                              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-800 shrink-0">
                                {optKey}
                              </span>
                              <div className="text-[11px]">
                                <ChemFormula content={String(optText)} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Statements Phần II */}
                      {q.partNumber === 2 && Array.isArray(q.statements) && (
                        <div className="space-y-1.5 text-xs">
                          {q.statements.map((st: any, sIdx: number) => (
                            <div
                              key={sIdx}
                              className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3 text-[11px]"
                            >
                              <div className="flex items-start gap-2 min-w-0">
                                <span className="font-mono font-bold text-slate-400 shrink-0">{st.key})</span>
                                <div className="text-slate-300 min-w-0 break-words overflow-x-auto">
                                  <ChemFormula content={st.text} />
                                </div>
                              </div>
                              <span
                                className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded font-black text-[10px] ${
                                  st.isTrue ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                                }`}
                              >
                                {st.isTrue ? "ĐÚNG" : "SAI"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Value Phần III */}
                      {q.partNumber === 3 && (
                        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs flex items-center justify-between">
                          <span className="text-slate-400">Đáp số chuẩn điền số:</span>
                          <span className="font-mono font-black text-sm text-[#00F5D4]">
                            {q.shortAnswerValue} {q.shortAnswerUnit}
                          </span>
                        </div>
                      )}

                      {q.explanation && (
                        <div className="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2 leading-relaxed">
                          <strong className="text-slate-300">Lời giải:</strong> <ChemFormula content={q.explanation} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* KHỐI 3: DANH SÁCH ĐỀ THI DO BẠN QUẢN LÝ & XUẤT BẢN */}
          <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-purple-400 shrink-0" />
                  <span>Kho Đề Thi Do Giáo Viên Quản Lý ({myExams.length} đề)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Học sinh có thể truy cập trực tiếp bằng mã đề hoặc link chia sẻ để làm online.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchMyExams}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loadingMyExams ? "animate-spin" : ""}`} />
                <span>Làm mới</span>
              </button>
            </div>

            {loadingMyExams ? (
              <div className="p-8 text-center text-slate-400 text-xs">Đang tải danh sách đề thi...</div>
            ) : myExams.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Chưa có đề thi nào được tạo. Hãy tải file lên hoặc dùng AI để tạo đề đầu tiên của bạn!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myExams.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 transition flex flex-col h-full justify-between gap-3.5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 whitespace-nowrap">
                          {ex.code}
                        </span>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap">
                          Khối {ex.grade} • {ex.durationMinutes} phút
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-white line-clamp-2">{ex.title}</h4>
                      <p className="text-xs text-slate-400 line-clamp-2">{ex.description}</p>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-slate-800/80 mt-auto">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Câu hỏi: <strong className="text-white">{ex.questionCount}</strong></span>
                        <span>Đã nộp bài: <strong className="text-[#00F5D4]">{ex.submissionCount}</strong></span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {ex.isMine && (
                          <Link
                            href={`/teacher/questions?examId=${ex.id}`}
                            className="py-1.5 px-2.5 rounded-lg bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-xs font-semibold text-purple-300 transition flex items-center justify-center gap-1 whitespace-nowrap"
                            title="Mở trình biên tập câu hỏi"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" />
                            <span>Soạn câu hỏi</span>
                          </Link>
                        )}
                        {ex.isMine && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingExam({
                                id: ex.id,
                                title: ex.title,
                                description: ex.description || "",
                              })
                            }
                            className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-400 hover:text-amber-300 transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                            title="Đổi tên đề thi"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" />
                            <span>Đổi tên</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => copyShareLink(ex.id)}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          {copiedExamId === ex.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="text-emerald-400">Đã copy!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                              <span>Copy link</span>
                            </>
                          )}
                        </button>

                        <a
                          href={`/student/exam/${ex.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="py-1.5 px-3 rounded-lg bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 text-[#00F5D4] border border-[#00F5D4]/30 text-xs font-bold transition flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>Làm thử</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>

                        {ex.isMine && (
                          <button
                            type="button"
                            onClick={() => handleDeleteExam(ex.id)}
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition cursor-pointer shrink-0"
                            title="Xóa đề thi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* RENAME EXAM MODAL */}
      {editingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-3xl bg-slate-900 border border-[#00F5D4]/40 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#00F5D4]" />
                Đổi Tên &amp; Ghi Chú Đề Thi
              </h3>
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-bold block mb-1.5">
                  Tiêu đề đề thi mới *
                </label>
                <input
                  type="text"
                  value={editingExam.title}
                  onChange={(e) => setEditingExam({ ...editingExam, title: e.target.value })}
                  placeholder="VD: Đề kiểm tra 15 phút Ester - Lớp 12A1"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1.5">
                  Mô tả / Ghi chú (Tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={editingExam.description}
                  onChange={(e) => setEditingExam({ ...editingExam, description: e.target.value })}
                  placeholder="VD: Đề dành riêng cho lớp 12A1 làm trước thứ 6..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4] resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={renameLoading || !editingExam.title.trim()}
                onClick={handleRenameExam}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#00F5D4] hover:bg-[#00F5D4]/90 text-slate-950 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {renameLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RENAME SUCCESS TOAST */}
      {renameToast && (
        <div className="fixed bottom-20 right-6 z-50 px-4 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-xl flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-slate-950 shrink-0" />
          <span>{renameToast}</span>
        </div>
      )}
    </main>
  );
}

export default function TeacherDashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải...</div>}>
      <TeacherDashboardContent />
    </Suspense>
  );
}
