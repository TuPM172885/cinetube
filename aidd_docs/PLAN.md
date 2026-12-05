# CineTube — kế hoạch & bảng task

Web xem phim tổng hợp phim **hợp pháp** từ các kênh/playlist YouTube chính chủ (whitelist do admin quản lý),
phát bằng **YouTube IFrame Player nhúng** ngay trên web. Không tải/re-host video, không che/sửa player.

## Kiến trúc

- Next.js 16 (App Router, TypeScript, Tailwind v4) — `src/app`
- Prisma 6 + PostgreSQL trên Neon (`prisma/schema.prisma`; `DATABASE_URL` pooled + `DATABASE_URL_UNPOOLED` cho `db push`, trong `.env`)
- Đồng bộ: YouTube Data API v3 theo **playlist** (playlistItems.list + videos.list ≈ 1–2 unit/50 video),
  KHÔNG dùng search.list (100 unit). Tìm kiếm trên web = tìm trong DB.
- Làm giàu: TMDB (poster, thể loại, năm, điểm) + Claude (tóm tắt tiếng Việt), đều tùy chọn.
- Chế độ demo: không có API key vẫn chạy được trên dữ liệu seed (phim mở Blender Studio, CC-BY).
- Auth tự viết: scrypt (node:crypto) + session cookie `ct_session` lưu trong bảng Session.
- Giao diện tiếng Việt, theme tối kiểu rạp phim.

## Hợp đồng giữa các module (KHÔNG đổi chữ ký nếu không báo master)

| File | Chủ sở hữu | Dùng bởi |
|---|---|---|
| `src/lib/db.ts`, `constants.ts`, `env.ts`, `types.ts`, `prisma/schema.prisma` | Master | Tất cả |
| `src/lib/sync/index.ts` (`addSource`, `syncSource`, `syncAllSources`, `checkMoviesHealth`, `enrichMovies`, `isYoutubeConfigured`) | A | C (admin) |
| `src/lib/auth/session.ts` (`getCurrentUser`, `requireUser`, `requireAdmin`) | C | B, C |
| `src/lib/user.ts` (`getContinueWatching`, `getWatchlist`, `isInWatchlist`, `getResumePosition`) | C | B |
| `src/components/user/UserMenu.tsx` (server, không props) | C | B (header) |
| `src/components/user/WatchlistButton.tsx` (`{movieId, initialInList, loggedIn}`) | C | B (trang xem phim) |
| `src/components/catalog/MovieGrid.tsx` (`{movies: MovieCard[], emptyText?}`) | B | C (trang /me, admin) |
| `POST /api/progress` body `{movieId, positionSec, durationSec}` → 204; 401 khi chưa đăng nhập | C | B (player) |
| `POST/DELETE /api/watchlist` body `{movieId}` → 200 `{inList}`; 401 khi chưa đăng nhập | C | C |

Các file trên hiện là **stub**: chủ sở hữu thay phần thân, giữ nguyên chữ ký.
Có thể THÊM export mới vào file của mình. Cần sửa file của người khác hoặc file Master → ghi vào báo cáo, không tự sửa.

## Bảng task

### Agent A — Đồng bộ dữ liệu (backend)
Sở hữu: `src/lib/youtube/**`, `src/lib/tmdb/**`, `src/lib/ai/**`, `src/lib/sync/**`, `src/lib/slug.ts`,
`src/app/api/cron/**`, `scripts/**`, `prisma/seed.ts`, `tests/sync/**`.
- A1 YouTube client (fetch, key, lỗi quota/403 rõ ràng), parse ISO-8601 duration.
- A2 `addSource`: nhận URL kênh (`/channel/UC…`, `/@handle`), URL playlist (`?list=`), hoặc id thô.
- A3 `syncSource`: duyệt playlist (uploads của kênh hoặc playlist), lấy chi tiết video theo lô 50,
  lọc: `embeddable`, `privacyStatus=public`, không chặn ở `APP_REGION`, dài ≥ `MIN_MOVIE_DURATION_MIN`, không phải livestream đang chạy.
  Upsert Movie (slug duy nhất từ tiêu đề, bỏ dấu tiếng Việt), cập nhật viewCount; ghi SyncLog.
- A4 `checkMoviesHealth`: video bị xóa/private/không nhúng/chặn vùng → status HIDDEN; video hồi phục → ACTIVE.
- A5 `enrichMovies`: TMDB search theo tiêu đề (+năm), gán poster/backdrop/overview/genres/rating; AI summary qua Anthropic Messages API (model `claude-haiku-5-5`) nếu có key. Thiếu key → bỏ qua êm.
- A6 `prisma/seed.ts` + script `db:seed`: thể loại chuẩn (tiếng Việt), 1 Source demo, ~8 phim mở Blender Studio với youtubeId đã **kiểm chứng** qua oEmbed; 1 tài khoản admin demo (email `admin@cinetube.local`, mật khẩu ghi trong README). Hash mật khẩu dùng `hashPassword` của C — nếu chưa có thì tạm tự hash scrypt cùng định dạng (xem mục Auth).
- A7 `scripts/sync.ts` (CLI: `npm run sync`, `npm run sync -- --health`, `--enrich`), route `GET /api/cron/sync` & `/api/cron/health` bảo vệ bằng `Authorization: Bearer CRON_SECRET`.
- A8 Unit test (vitest) cho duration, slug, parse URL nguồn, lọc video (fetch được mock).

### Agent B — Danh mục & trình phát (frontend)
Sở hữu: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/not-found.tsx`, `src/app/movies/**`,
`src/app/genres/**`, `src/components/catalog/**`, `src/components/player/**`, `src/components/layout/**`, `src/components/ui/**`,
`src/lib/catalog.ts`, `src/lib/format.ts`, `tests/catalog/**`.
- B1 Layout + Header (logo, nav thể loại, ô tìm kiếm → `/movies?q=`, `<UserMenu/>`), Footer có ghi chú nguồn/bản quyền ("Video thuộc quyền sở hữu của kênh YouTube gốc").
- B2 `src/lib/catalog.ts`: `getHomeSections`, `listMovies({q, genre, year, sort, page})` (chỉ status ACTIVE), `getMovieBySlug`, `getRelatedMovies`, `listGenres`.
- B3 Trang chủ: hero (phim nổi bật), hàng "Xem tiếp" (khi đăng nhập), Mới cập nhật, Xem nhiều, theo thể loại. Trạng thái rỗng thân thiện khi DB trống.
- B4 `/movies`: lọc thể loại/năm/sắp xếp/tìm kiếm + phân trang (query string, server component).
- B5 `/movies/[slug]`: trình phát + thông tin + WatchlistButton + phim liên quan; `generateMetadata`.
- B6 `YouTubePlayer` (client, IFrame Player API): `youtube-nocookie.com`, bắt đầu tại `startAt`, gửi tiến độ mỗi 15s + khi pause/ended/rời trang (sendBeacon) nếu `loggedIn`; hiển thị lỗi khi video không phát được.
- B7 `/genres/[slug]`, `not-found`, `loading`. Responsive mobile, ảnh dùng `next/image` (cấu hình `i.ytimg.com`, `image.tmdb.org`) hoặc `<img>` có lý do.
- B8 Unit test cho `format.ts` và phần dựng query của `listMovies`.

### Agent C — Tài khoản, cá nhân hóa & quản trị
Sở hữu: `src/lib/auth/**`, `src/lib/user.ts`, `src/app/(auth)/**`, `src/app/api/auth/**`, `src/app/api/watchlist/**`,
`src/app/api/progress/**`, `src/app/me/**`, `src/app/admin/**`, `src/components/user/**`, `src/components/admin/**`, `tests/auth/**`.
- C1 `src/lib/auth/password.ts`: `hashPassword`/`verifyPassword` scrypt, định dạng `scrypt$<saltHex>$<hashHex>`, so sánh timingSafeEqual.
- C2 Session: tạo/hủy, cookie httpOnly sameSite=lax secure(prod), TTL `SESSION_TTL_DAYS`; `getCurrentUser` dùng `cache()` của React.
- C3 `/login`, `/register` (server actions + zod, thông báo lỗi tiếng Việt), đăng xuất. Đăng ký luôn tạo USER; cấp ADMIN bằng seed hoặc `npm run admin:promote -- <email>` (không tin email chưa xác minh).
- C4 API watchlist & progress theo hợp đồng (validate zod, kiểm tra movie tồn tại). Progress ≥ 95% → coi như đã xem xong (resume = 0).
- C5 `src/lib/user.ts` + `/me/watchlist`, `/me/history` (dùng MovieGrid). UserMenu, WatchlistButton (optimistic, chưa đăng nhập → chuyển /login?next=).
- C6 `/admin`: tổng quan (số phim, nguồn, lần sync gần nhất, banner "chế độ demo" khi chưa có YOUTUBE_API_KEY); `/admin/sources` (thêm qua `addSource`, bật/tắt, "Đồng bộ ngay" → `syncSource`); `/admin/movies` (tìm, ẩn/hiện); `/admin/logs` (SyncLog). Mọi action kiểm tra `requireAdmin`.
- C7 Unit test password + validate progress.

## Quy ước chung
- Node 22: mọi lệnh chạy với `PATH` có `C:\Users\addmin\AppData\Local\nvm\v22.23.5` đứng đầu (Node mặc định của máy là 16).
- Next.js 16 khác bản bạn nhớ: đọc `node_modules/next/dist/docs/` trước khi viết (params là Promise, `proxy.ts` thay middleware, v.v.).
- Server component mặc định; `"use client"` chỉ khi cần. Truy cập DB chỉ ở server.
- Không thêm dependency mới nếu không thật cần; nếu thêm, ghi rõ trong báo cáo.
- Không commit, không push. Không sửa file ngoài phạm vi sở hữu.
- Xong việc: `npm run typecheck` (= next typegen + tsc) và `npx vitest run <thư mục test của mình>` phải sạch với file của mình.

## Trạng thái (2026-12-04)

| Vòng | Việc | Kết quả |
|---|---|---|
| 1 | A/B/C xây song song A1–A8, B1–B8, C1–C7; master tích hợp | typecheck/lint/build sạch, 131 test; sửa `<main>` lồng nhau, lint quét `.aidd/`, player ghi đè tiến độ về 0 |
| Review 1 | Reviewer: 1 high, 4 medium, 6 low | changes-requested |
| 2 | A/B/C sửa song song; master thêm `hiddenByAdmin`, `src/proxy.ts` (404 thật), env an toàn | 166 test, kiểm chứng bằng curl + trình duyệt |
| Review 2 | Reviewer xác nhận 11/11 bản sửa, 3 low còn lại | **approve** |
| 3 | Master sửa 3 low: proxy chỉ chặn GET/HEAD, không cập nhật `lastSyncedAt` khi scan bị cắt, cron `?full=1`; gỡ `ADMIN_EMAILS` | sạch |

Phase 2 — nâng cấp giao diện: xem [PLAN-phase2-ui.md](PLAN-phase2-ui.md).

Phase 3 — tổng hợp phim AI nhiều tập từ nhiều kênh (nới quy tắc nguồn cho loại `AI_SERIES`): xem [PLAN-ai-series.md](PLAN-ai-series.md).

Việc tiếp theo (cần người dùng): YouTube/TMDB/Anthropic API key thật, danh sách kênh chính chủ, chọn nơi deploy + PostgreSQL.
