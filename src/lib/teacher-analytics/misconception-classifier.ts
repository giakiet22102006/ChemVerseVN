import { MisconceptionCategory } from "@/lib/ai-exam-generator";

const EFFICIENCY_KEYWORDS = [
  "hiệu suất",
  "h%",
  "làm tròn",
  "dung sai",
  "thực tế",
  "tạp chất",
  "quên nhân",
  "quên chia",
];

const IUPAC_KEYWORDS = [
  "danh pháp",
  "tên gọi",
  "iupac",
  "gốc",
  "thay thế",
  "đọc là",
  "nhánh",
  "ethanoate",
  "methanoate",
  "ethanal",
  "propanone",
  "sodium",
  "copper",
  "iron",
  "đồng phân",
];

const CONSERVATION_KEYWORDS = [
  "bảo toàn",
  "bảo toàn e",
  "bảo toàn electron",
  "bảo toàn khối lượng",
  "bảo toàn nguyên tố",
  "bảo toàn điện tích",
  "faraday",
  "sức điện động",
  "thế điện cực",
  "ph =",
  "mol e",
  "trao đổi e",
];

function includesAnyKeyword(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

export function classifyMisconception(
  statementText: string = "",
  trapExplanation: string = "",
  stemText: string = "",
  conservationMethod: string = ""
): { category: MisconceptionCategory; label: string; action: string } {
  const combined =
    `${statementText} ${trapExplanation} ${stemText} ${conservationMethod}`.toLowerCase();

  if (includesAnyKeyword(combined, EFFICIENCY_KEYWORDS)) {
    return {
      category: "EFFICIENCY_ROUNDING",
      label: "Quên hiệu suất / Làm tròn số học",
      action:
        "Nhắc học sinh luôn vẽ sơ đồ chuyển hóa và nhân chia hiệu suất H% theo chiều thuận/nghịch trước khi bấm máy.",
    };
  }

  if (includesAnyKeyword(combined, IUPAC_KEYWORDS)) {
    return {
      category: "IUPAC_NOMENCLATURE",
      label: "Sai danh pháp IUPAC GDPT 2018",
      action:
        "Tổ chức kiểm tra nhanh 5 phút đầu giờ bảng tra cứu danh pháp IUPAC thay thế (gốc alkyl + carboxylate/carbonyl/amine).",
    };
  }

  if (includesAnyKeyword(combined, CONSERVATION_KEYWORDS)) {
    return {
      category: "CONSERVATION_FORMULA",
      label: "Sai công thức Bảo toàn",
      action:
        "Hướng dẫn học sinh thiết lập phương trình bảo toàn tổng mol electron nhường = nhận và kiểm tra bảo toàn điện tích.",
    };
  }

  return {
    category: "LAB_PRACTICAL",
    label: "Sai bản chất thí nghiệm & Hiện tượng",
    action:
      "Chiếu lại video mô phỏng thí nghiệm thật, nhấn mạnh khối lượng riêng tách lớp (nổi/chìm) và cơ chế đun cách thủy.",
  };
}

export function getMisconceptionCategoryMeta(category: MisconceptionCategory): {
  label: string;
  description: string;
  classroomAction: string;
} {
  switch (category) {
    case "IUPAC_NOMENCLATURE":
      return {
        label: "Sai danh pháp IUPAC GDPT 2018",
        description:
          "Nhầm lẫn tên gọi mới của gốc alkyl, acid carboxylate, hợp chất carbonyl và kim loại chuyển tiếp.",
        classroomAction:
          "Tổ chức truy bài đầu giờ bằng Flashcard thẻ nguyên tố và bảng danh pháp thay thế.",
      };
    case "LAB_PRACTICAL":
      return {
        label: "Sai bản chất thí nghiệm & Hiện tượng",
        description:
          "Mắc bẫy về thứ tự thêm thuốc thử, nhiệt độ phản ứng, hiện tượng màu sắc và sự tách lớp dung dịch.",
        classroomAction:
          "Sử dụng phòng Thí nghiệm Ảo (/student/virtual-lab) để học sinh trực quan hóa cơ chế phản ứng.",
      };
    case "CONSERVATION_FORMULA":
      return {
        label: "Sai công thức Bảo toàn",
        description:
          "Sai lệch khi lập hệ phương trình bảo toàn electron, bảo toàn khối lượng hoặc bảo toàn mol nguyên tố.",
        classroomAction:
          "Rèn luyện chuyên đề 'Kỹ thuật 4 Định luật Bảo toàn' trên Gia sư Socratic AI.",
      };
    case "EFFICIENCY_ROUNDING":
      return {
        label: "Quên hiệu suất / Làm tròn số học",
        description:
          "Bỏ quên nhân chia hiệu suất phản ứng H% hoặc sai số làm tròn số thập phân trong câu trả lời ngắn.",
        classroomAction:
          "Quy ước bước kiểm tra 30 giây cuối cùng trước khi điền số đáp án Phần III.",
      };
  }
}
