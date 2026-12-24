# Tibo & Wisp học tiếng Nhật

App học tiếng Nhật kiểu Duolingo, cài được lên iPhone (PWA), chạy offline.

- **N5** (Minna no Nihongo I, bài 1–25): 977 từ vựng, 101 mẫu ngữ pháp
- **N4** (Minna no Nihongo II, bài 26–50): 970 từ vựng, 87 mẫu ngữ pháp
- **N3** (Minna Trung cấp I, bài 1–12): 92 mẫu ngữ pháp theo từng bài của sách, 553 từ vựng N3 chọn theo chủ đề (không phải bảng từ của sách), 12 bài đọc hiểu tự viết
- **Hán tự**: 555 chữ N5–N3, thứ tự nét có hoạt hình, tập viết bằng ngón tay
- **Luyện nghe**: chép chính tả (bàn phím kana trong app), shadowing ghi âm
- **Thi thử JLPT** N5/N4/N3: đề tự soạn mỗi lần một đề, bấm giờ, chấm theo 4 phần (từ vựng – chữ Hán, ngữ pháp, đọc hiểu, nghe)
- **Trò chơi**: Lật thẻ trí nhớ, Wisp hứng chữ
- **Nhiệm vụ hằng ngày**: 3 nhiệm vụ mỗi ngày, nhận hạt dẻ 🌰 để nuôi Wisp lớn dần, 15 huy hiệu

Thứ tự nét chữ Hán lấy từ [KanjiVG](https://kanjivg.tagaini.net) (c) Ulrich Apel, giấy phép CC BY-SA 3.0.

Tính năng: màn "Hôm nay", lộ trình bài 6 bước, ôn tập lặp lại ngắt quãng (1→3→7→16→35 ngày), quiz tổng hợp, Sổ tay ⭐, chế độ tối.

Câu ví dụ, giải thích và bài tập do app tự soạn; danh sách từ và mẫu ngữ pháp theo thứ tự bài của giáo trình.

Mở bằng Safari trên iPhone → Chia sẻ → **Thêm vào MH chính**.

Cấu trúc:
- `index.html`, `app.js`, `style.css` — giao diện và logic
- `data/levels.js` — kho dữ liệu theo cấp và phần tải khi cần; `data/n5/`, `data/n4/`, `data/n3/` — từ vựng (`vocab*.js`), ngữ pháp (`grammar*.js`), bài đọc (`reading.js`)
  - Từ vựng và Hán tự nạp đủ 3 cấp khi mở app; ngữ pháp và bài đọc chỉ nạp cấp đang học; `data/strokes.js` nạp khi mở chữ Hán
  - Thêm file ngữ pháp mới: khai báo trong `LAZY` (`data/levels.js`) và `FILES` (`sw.js`); đổi số mẫu thì sửa `ng` trong `LEVELS` (`app.js`)
- `img/` — hình Tibo & Wisp
- `sw.js` — lưu offline. Đổi `VERSION` mỗi lần cập nhật code hoặc bài học; chỉ đổi `STATIC` khi thay hình hoặc `strokes.js`
