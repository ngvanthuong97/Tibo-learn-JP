# Tibo & Wisp học tiếng Nhật

App học tiếng Nhật kiểu Duolingo, cài được lên iPhone (PWA), chạy offline.

- **N5** (Minna no Nihongo I, bài 1–25): 977 từ vựng, 101 mẫu ngữ pháp
- **N4** (Minna no Nihongo II, bài 26–50): 970 từ vựng, 87 mẫu ngữ pháp
- **Hán tự**: 270 chữ N5–N4, thứ tự nét có hoạt hình, tập viết bằng ngón tay
- **Luyện nghe**: chép chính tả (bàn phím kana trong app), shadowing ghi âm
- Sắp tới: N3 (Minna Trung cấp I), thi thử, trò chơi

Thứ tự nét chữ Hán lấy từ [KanjiVG](https://kanjivg.tagaini.net) (c) Ulrich Apel, giấy phép CC BY-SA 3.0.

Tính năng: màn "Hôm nay", lộ trình bài 6 bước, ôn tập lặp lại ngắt quãng (1→3→7→16→35 ngày), quiz tổng hợp, Sổ tay ⭐, chế độ tối.

Câu ví dụ, giải thích và bài tập do app tự soạn; danh sách từ và mẫu ngữ pháp theo thứ tự bài của giáo trình.

Mở bằng Safari trên iPhone → Chia sẻ → **Thêm vào MH chính**.

Cấu trúc:
- `index.html`, `app.js`, `style.css` — giao diện và logic
- `data/levels.js` — kho dữ liệu theo cấp; `data/n5/`, `data/n4/` — từ vựng (`vocab*.js`) và ngữ pháp (`grammar*.js`)
- `img/` — hình Tibo & Wisp
- `sw.js` — lưu offline (đổi `VERSION` mỗi lần cập nhật)
