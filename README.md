# CineTube 🎬

Nền tảng tổng hợp và xem phim **hợp pháp** từ YouTube: admin chọn các kênh/playlist chính chủ,
hệ thống tự đồng bộ phim, làm giàu thông tin (TMDB, AI) và phát ngay trên web bằng trình phát nhúng của YouTube.
Xây dựng theo quy trình [AI-Driven Dev Framework](https://github.com/ai-driven-dev/framework).

## Chạy local

Yêu cầu Node ≥ 22.12.

```bash
npm install
cp .env.example .env      # điền key nếu có; không có key vẫn chạy chế độ demo
npm run db:push           # tạo bảng trên PostgreSQL
npm run db:seed           # thể loại + phim demo (Blender Studio, CC-BY) + tài khoản admin
npm run dev               # http://localhost:3000
```

Tài khoản admin demo: `admin@cinetube.local` / `admin123` → vào `/admin`.
Cấp quyền admin cho tài khoản khác (đã đăng ký): `npm run admin:promote -- email@example.com` (thêm `--demote` để gỡ).

## Đồng bộ phim thật

1. Tạo YouTube Data API v3 key, điền `YOUTUBE_API_KEY` trong `.env`.
2. Vào `/admin/sources`, dán URL kênh (`https://www.youtube.com/@ten-kenh`) hoặc playlist chính chủ.
3. Bấm **Đồng bộ ngay**, hoặc chạy:

```bash
npm run sync              # đồng bộ mọi nguồn đang bật
npm run sync -- --health  # kiểm tra video bị gỡ / chặn vùng / tắt nhúng
npm run sync -- --enrich  # bổ sung poster, thể loại (TMDB) và tóm tắt AI
```

Hoặc gọi định kỳ `GET /api/cron/sync` (thêm `?full=1` khoảng mỗi tuần để quét lại toàn bộ kênh) và `/api/cron/health` với header `Authorization: Bearer $CRON_SECRET` (secret ≥ 16 ký tự; để trống = tắt cron).

## Kiểm tra

```bash
npm run typecheck && npm test && npm run lint && npm run build
```

## Nguyên tắc nội dung

- Chỉ thêm nguồn chính chủ / có quyền phân phối. Video vẫn thuộc về kênh gốc; lượt xem được tính cho kênh gốc.
- Không tải, lưu trữ lại hay che trình phát YouTube. Tuân thủ YouTube API Services Terms & Developer Policies.
