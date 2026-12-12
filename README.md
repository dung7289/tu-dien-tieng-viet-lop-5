# Từ Điển & Ngữ Pháp Tiếng Việt Lớp 5

Ứng dụng học tập ngoại tuyến (không cần cài đặt thêm thư viện) giúp học sinh lớp 5 tra cứu từ ngữ thông dụng, ôn tập ngữ pháp trọng tâm và luyện làm bài kiểm tra trắc nghiệm.

## Cách mở ứng dụng

- **Cách 1 (Khuyên dùng):** Nhấp đúp vào tệp `Mo_Tu_Dien_Tieng_Viet_Lop_5.bat`. Trình duyệt sẽ tự động mở ứng dụng tại `http://127.0.0.1:5176` (hoặc mở trực tiếp `index.html` nếu máy chưa cài Node.js).
- **Cách 2 (Mở trực tiếp):** Nhấp đúp trực tiếp vào tệp `index.html` để mở bằng trình duyệt web.

## Cấu trúc thư mục

- `index.html`: Giao diện chính của ứng dụng gồm 4 mục (`Từ điển`, `Ngữ pháp`, `Trắc nghiệm`, `Sổ tay & Tiến độ`).
- `styles.css`: Giao diện thân thiện cho học sinh tiểu học, hỗ trợ máy tính và điện thoại.
- `app.js`: Xử lý tra cứu tiếng Việt không dấu/có dấu, đọc to, lưu sổ tay, sinh câu hỏi trắc nghiệm, hệ thống điểm thưởng Sao & Huy hiệu và lưu tiến độ vào `localStorage`.
- `data/dictionary.js` & `data/dictionary_extra_*.js`: Dữ liệu hơn 300 mục từ ngữ, thành ngữ, từ láy, từ nhiều nghĩa, từ đồng âm và thuật ngữ ngữ pháp lớp 5.
- `data/grammar.js`: 6 chuyên đề ngữ pháp Tiếng Việt lớp 5 kèm ví dụ và mẹo làm bài.
- `data/quizzes.js`: Ngân hàng 66 câu hỏi trắc nghiệm theo 6 chuyên đề có giải thích chi tiết.
- `server.mjs`: Máy chủ Node.js nhẹ phục vụ nội dung tĩnh và `/api/health`.
