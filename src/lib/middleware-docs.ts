/**
 * Static Markdown documents served via Content Negotiation (`Accept: text/markdown`)
 * by `src/middleware.ts` for AI agents and developer tooling.
 */

export const MARKDOWN_HOMEPAGE_BODY = `# ChemVerse VN — Nền Tảng Học Tập & Luyện Thi Hóa Học THPT 2025

ChemVerse VN là hệ sinh thái số hóa học tập, thực hành thí nghiệm ảo 3D và luyện thi môn Hóa học Trung học Phổ thông (Lớp 10, 11, 12) theo Chương trình Giáo dục Phổ thông (GDPT) 2018 và ma trận cấu trúc đề thi Tốt nghiệp THPT từ năm 2025 của Bộ Giáo dục & Đào tạo Việt Nam.

## Tính Năng & Không Gian Học Tập Cốt Lõi
- **Lộ trình học theo khối lớp**: Hệ thống 13/13 chuyên đề & bài giảng Hóa 10, 11, 12 chuẩn hóa danh pháp tiếng Anh quốc tế IUPAC mới nhất, lưu tiến độ & XP/streak trên DB.
- **Phòng thi thử THPT 2025**: Ngân hàng 4 đề thi chuẩn 2025 đầy đủ 3 phần (18 câu nhiều lựa chọn, 4 câu đúng/sai đa lệnh, 6 câu trả lời ngắn).
- **Phòng thí nghiệm ảo 3D**: Trực quan hóa cấu trúc nguyên tử, mô hình phân tử 3D, mô phỏng chuẩn độ axit - bazơ với chỉ thị màu và tính tan.
- **Công cụ Hóa học tương tác**: Bảng tuần hoàn 118 nguyên tố hóa học, bảng tính tan 154 cặp & màu kết tủa, dãy điện hóa, pin Galvani và cân bằng oxi hóa–khử toán học.
- **Gia sư AI Socratic**: Hướng dẫn học sinh giải bài theo 4 định luật Bảo toàn (Khối lượng, Mol, Điện tích, Electron).
- **Local SSOT CLI**: \`npm run cli -- element Au\` | \`npm run cli -- solubility Ba2+ SO42-\` | \`npm run cli -- redox "Cu + HNO3 -> Cu(NO3)2 + NO + H2O"\` (hoặc \`node bin/chemverse.js <command>\`)

## Điều Hướng Nhanh Cho AI Agents & Người Dùng
- **Lộ trình học**: https://chem-verse-vn.vercel.app/student/learn
- **Phòng thi thử 2025**: https://chem-verse-vn.vercel.app/student/exams
- **Phòng thí nghiệm ảo**: https://chem-verse-vn.vercel.app/student/virtual-lab
- **Bảng tuần hoàn 118 nguyên tố**: https://chem-verse-vn.vercel.app/tools/periodic-table
- **Bảng tính tan & Dãy điện hóa**: https://chem-verse-vn.vercel.app/tools/chem-reference
- **Giới thiệu**: https://chem-verse-vn.vercel.app/about
- **Liên hệ**: https://chem-verse-vn.vercel.app/contact
- **Chính sách bảo mật**: https://chem-verse-vn.vercel.app/privacy
- **Tài liệu Nhà phát triển & MCP**: https://chem-verse-vn.vercel.app/docs
- **Model Context Protocol (MCP)**: https://chem-verse-vn.vercel.app/.well-known/mcp
- **REST API v1**: https://chem-verse-vn.vercel.app/api/v1/elements
- **OpenAPI 3.1 Specification**: https://chem-verse-vn.vercel.app/openapi.json
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
- **Agent Instructions**: https://chem-verse-vn.vercel.app/llms.txt
`;

export const MARKDOWN_404_BODY = `# 404 Not Found — ChemVerse VN

Đường dẫn bạn yêu cầu không tồn tại trên hệ thống ChemVerse VN.

### Tài nguyên tham khảo dành cho AI Agents & Người dùng:
- **Trang chủ ChemVerse VN**: https://chem-verse-vn.vercel.app/
- **Agent Instructions (when-to-use guidance)**: https://chem-verse-vn.vercel.app/llms.txt
- **Sitemap XML**: https://chem-verse-vn.vercel.app/sitemap.xml
- **Tài liệu Nhà phát triển & MCP**: https://chem-verse-vn.vercel.app/docs
- **Model Context Protocol (MCP) Server**: https://chem-verse-vn.vercel.app/.well-known/mcp
- **OpenAPI 3.1 Spec**: https://chem-verse-vn.vercel.app/openapi.json
`;

export const MARKDOWN_ABOUT_BODY = `# Giới Thiệu Dự Án ChemVerse VN — Nền Tảng Hóa Học THPT Chuẩn 2025

ChemVerse VN là nền tảng học tập, ôn luyện và làm chủ môn Hóa học THPT theo chuẩn Chương trình GDPT 2018 và cấu trúc đề thi Tốt nghiệp THPT mới từ năm 2025 của Bộ GD&ĐT Việt Nam.

## Sứ Mệnh Giáo Dục
- Trực quan hóa kiến thức hóa học trừu tượng thông qua mô phỏng 3D và phòng lab ảo.
- Phổ cập danh pháp quốc tế IUPAC theo định hướng hiện đại hóa giáo dục.
- Đồng hành cùng học sinh và giáo viên trong cấu trúc đề thi mới 3 phần (nhiều lựa chọn, đúng/sai, trả lời ngắn).

## Liên Kết Hữu Ích
- **Trang chủ**: https://chem-verse-vn.vercel.app/
- **Liên hệ**: https://chem-verse-vn.vercel.app/contact
- **Bảo mật**: https://chem-verse-vn.vercel.app/privacy
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
- **Agent Spec**: https://chem-verse-vn.vercel.app/llms.txt
`;

export const MARKDOWN_CONTACT_BODY = `# Liên Hệ Ban Quản Trị & Đội Ngũ Phát Triển ChemVerse VN

Thông tin liên hệ chính thức của ChemVerse VN phục vụ hỗ trợ kỹ thuật, hợp tác trường học và góp ý đề thi:
- **Địa chỉ trụ sở**: Tòa nhà ChemVerse Tech, Số 1 Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội, Việt Nam. Mã bưu chính: 100000.
- **Hotline**: +84-24-3869-2025 (08:00 – 21:00 GMT+7, Thứ 2 – Thứ 7).
- **Email Hỗ trợ**: support@chemverse.vn
- **Email Học vụ & Đề thi**: academic@chemverse.vn
- **Website**: https://chem-verse-vn.vercel.app/
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
`;

export const MARKDOWN_PRIVACY_BODY = `# Chính Sách Bảo Mật Thông Tin & Quyền Riêng Tư — ChemVerse VN

ChemVerse VN cam kết bảo vệ dữ liệu cá nhân của học sinh và giáo viên theo Nghị định 13/2023/NĐ-CP:
1. **Thu thập tối thiểu**: Chỉ lưu thông tin tài khoản và lịch sử làm bài thi. Mật khẩu được mã hóa một chiều an toàn bằng Bcrypt/PBKDF2.
2. **Bảo mật phiên đăng nhập**: Sử dụng HTTP-Only Secure JWT cookie và bảo vệ chống gian lận kiểm tra chéo thiết bị.
3. **Không thương mại hóa**: Tuyệt đối không bán dữ liệu học sinh/giáo viên cho bên thứ ba.
4. **Quyền người dùng**: Có quyền yêu cầu truy xuất hoặc xóa vĩnh viễn dữ liệu tài khoản bất cứ lúc nào.
`;

export const MARKDOWN_DOCS_BODY = `# Tài Liệu Nhà Phát Triển, REST API v1, CLI Tool & Model Context Protocol (MCP) | ChemVerse VN

ChemVerse VN cung cấp các chuẩn kết nối mở cho nhà phát triển và AI Agents (Claude, ChatGPT, Cursor, Gemini):

## 1. Local SSOT CLI Tool
\`\`\`bash
npm run cli -- element Au
npm run cli -- solubility Ba2+ SO42-
npm run cli -- redox "Cu + HNO3 -> Cu(NO3)2 + NO + H2O"
npm run cli -- exam-2025
npm run cli -- mcp
# Hoặc chạy trực tiếp: node bin/chemverse.js <command>
\`\`\`

## 2. Model Context Protocol (MCP)
- **Manifest / Discovery**: \`https://chem-verse-vn.vercel.app/.well-known/mcp\`
- **Endpoint**: \`https://chem-verse-vn.vercel.app/api/v1/mcp\`
- **Protocol**: JSON-RPC 2.0 (Streamable HTTP transport)
- **Tools**: \`search_chemical_element\`, \`check_solubility\` (154 cặp GDPT 2018), \`get_exam_structure_2025\`, \`balance_redox_reaction\` (cân bằng ma trận phân số RREF + bán phản ứng)
- **Resources (4/4)**: \`chemverse://elements/periodic-table\`, \`chemverse://data/solubility-rules\`, \`chemverse://curriculum/exam-matrix-2025\`, \`chemverse://guides/when-to-use\`

## 3. Versioned REST API (v1)
- \`GET /api/v1/elements?query=Fe\`
- \`GET /api/v1/solubility?cation=Ag%2B&anion=Cl-\`
- \`GET /api/v1/exam-structure\`
- Rate Limiting: 180 req/min with standard \`RateLimit-Limit\`, \`RateLimit-Remaining\`, \`RateLimit-Reset\` headers.

## 4. OpenAPI 3.1 & Content Negotiation
- **OpenAPI Spec**: https://chem-verse-vn.vercel.app/openapi.json
- **Markdown Negotiation**: Gửi header \`Accept: text/markdown\` đến bất kỳ endpoint nào để nhận tài liệu dạng Markdown.
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
`;

export const MARKDOWN_PAGE_BODIES: Record<string, string> = {
  "/": MARKDOWN_HOMEPAGE_BODY,
  "/about": MARKDOWN_ABOUT_BODY,
  "/contact": MARKDOWN_CONTACT_BODY,
  "/privacy": MARKDOWN_PRIVACY_BODY,
  "/docs": MARKDOWN_DOCS_BODY,
  "/developer": MARKDOWN_DOCS_BODY,
};
