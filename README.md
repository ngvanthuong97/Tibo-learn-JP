# Tibo & Wisp học tiếng Nhật

App học tiếng Nhật kiểu Duolingo, cài được lên iPhone (PWA), chạy offline.

- Hiện có: **N4** (Minna no Nihongo II, bài 26–50) — 970 từ vựng, 87 mẫu ngữ pháp
- Sắp tới: N5, N3, N2, N1

Mở bằng Safari trên iPhone → Chia sẻ → **Thêm vào MH chính**.

Cấu trúc:
- `index.html`, `app.js`, `style.css` — giao diện và logic
- `data/n4/` — từ vựng (`vocab*.js`) và ngữ pháp (`grammar*.js`) N4
- `img/` — hình Tibo & Wisp
- `sw.js` — lưu offline (đổi `VERSION` mỗi lần cập nhật)
