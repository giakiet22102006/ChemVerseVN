import { FunctionDeclaration, Type } from "@google/genai";

export const TEACHER_ONLY_TOOLS = new Set([
  "get_teacher_classrooms",
  "get_classroom_analytics_summary",
  "get_classroom_student_performance",
  "get_curriculum_topics_and_lessons",
]);

export function getStudentToolDeclarations(): FunctionDeclaration[] {
  return [
    {
      name: "get_student_learning_profile",
      description:
        "Lấy hồ sơ học tập của học sinh hiện tại (khối lớp, bộ sách) và tối đa 5 bài thi gần nhất kèm điểm trung bình, lỗi sai/bẫy thường gặp để cá nhân hóa lộ trình ôn tập.",
      parameters: {
        type: Type.OBJECT,
        properties: {},
      },
    },
    {
      name: "search_curriculum_lessons",
      description:
        "Tìm kiếm bài học Hóa học chuẩn GDPT 2018 trong cơ sở dữ liệu theo từ khóa và khối lớp.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          query: {
            type: Type.STRING,
            description: "Từ khóa tên bài học, chuyên đề hoặc nội dung cần tìm (VD: Ester, Điện phân, Cân bằng).",
          },
          grade: {
            type: Type.INTEGER,
            description: "Khối lớp tùy chọn (10, 11 hoặc 12).",
          },
        },
        required: ["query"],
      },
    },
    {
      name: "get_lesson_details",
      description:
        "Lấy chi tiết tóm tắt, phương trình hóa học trọng tâm và mẹo giải nhanh theo định luật bảo toàn của một bài học qua slug.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          slug: {
            type: Type.STRING,
            description: "Slug định danh của bài học (lấy từ kết quả search_curriculum_lessons).",
          },
        },
        required: ["slug"],
      },
    },
    {
      name: "get_reviewed_exam_question",
      description:
        "Xem chi tiết câu hỏi, đáp án và lời giải của một câu trong đề thi mà học sinh ĐÃ NỘP BÀI (bị khóa nếu chưa nộp hoặc giáo viên ẩn đáp án).",
      parameters: {
        type: Type.OBJECT,
        properties: {
          examIdOrCode: {
            type: Type.STRING,
            description: "ID hoặc mã đề thi (VD: THPT2025-HOA-001).",
          },
          questionNumber: {
            type: Type.INTEGER,
            description: "Số thứ tự câu hỏi trong đề (1 - 28).",
          },
        },
        required: ["examIdOrCode", "questionNumber"],
      },
    },
    {
      name: "recommend_app_actions",
      description:
        "Đề xuất các nút điều hướng nhanh (action chips) dẫn tới bài học, phòng thi, phòng thí nghiệm ảo hoặc công cụ phù hợp trong ChemVerse VN.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          actions: {
            type: Type.ARRAY,
            description: "Danh sách tối đa 4 hành động đề xuất.",
            items: {
              type: Type.OBJECT,
              properties: {
                label: {
                  type: Type.STRING,
                  description: "Nhãn hiển thị ngắn gọn trên nút.",
                },
                href: {
                  type: Type.STRING,
                  description: "Đường dẫn nội bộ bắt đầu bằng /student/ hoặc /tools/.",
                },
                type: {
                  type: Type.STRING,
                  description: "Loại chip: lesson | exam | lab | classroom | tool.",
                },
              },
              required: ["label", "href"],
            },
          },
        },
        required: ["actions"],
      },
    },
  ];
}

export function getTeacherToolDeclarations(): FunctionDeclaration[] {
  return [
    {
      name: "get_teacher_classrooms",
      description:
        "Lấy danh sách các lớp học do giáo viên phụ trách, kèm số lượng học sinh APPROVED/PENDING và 3 bài tập giao gần nhất.",
      parameters: {
        type: Type.OBJECT,
        properties: {},
      },
    },
    {
      name: "get_classroom_analytics_summary",
      description:
        "Lấy báo cáo phân tích tổng quan kết quả thi, top chuyên đề sai nhiều, top bẫy Đúng/Sai và danh sách học sinh cần hỗ trợ.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          examId: {
            type: Type.STRING,
            description: "ID đề thi cụ thể cần lọc (tùy chọn).",
          },
          grade: {
            type: Type.INTEGER,
            description: "Khối lớp 10, 11 hoặc 12 cần lọc (tùy chọn).",
          },
        },
      },
    },
    {
      name: "get_classroom_student_performance",
      description:
        "Xem kết quả làm bài của học sinh trong một lớp học cụ thể cho các đề đã giao của lớp đó.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          classroomId: {
            type: Type.STRING,
            description: "ID của lớp học cần kiểm tra.",
          },
          studentQuery: {
            type: Type.STRING,
            description: "Tên hoặc email học sinh để lọc nhanh (tùy chọn).",
          },
        },
        required: ["classroomId"],
      },
    },
    {
      name: "get_curriculum_topics_and_lessons",
      description:
        "Tra cứu danh mục chuyên đề và bài giảng Hóa học chuẩn GDPT 2018 trong hệ thống.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          grade: {
            type: Type.INTEGER,
            description: "Khối lớp 10, 11 hoặc 12 (tùy chọn).",
          },
          query: {
            type: Type.STRING,
            description: "Từ khóa tìm kiếm chuyên đề/bài học (tùy chọn).",
          },
        },
      },
    },
  ];
}
