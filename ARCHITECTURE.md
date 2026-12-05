# CineTube — Tổng quan dự án, kiến trúc & workflow

> Tài liệu dành cho người mới tham gia dự án. Hướng dẫn cài đặt nhanh xem [README.md](README.md);
> hợp đồng module và lịch sử phát triển xem [aidd_docs/PLAN.md](aidd_docs/PLAN.md).

## 1. Dự án là gì?

**CineTube** là web xem phim tổng hợp phim **hợp pháp** từ các kênh/playlist YouTube **chính chủ**.

- Admin quản lý một danh sách trắng (whitelist) các kênh/playlist YouTube.
- Hệ thống tự đồng bộ video dài (mặc định ≥ 40 phút) thành "phim", làm giàu thông tin (poster, thể loại,
  điểm từ TMDB; tóm tắt tiếng Việt bằng Claude).
- Người xem duyệt, tìm kiếm, lọc phim và xem ngay trên web bằng **trình phát nhúng của YouTube**.
  Lượt xem vẫn tính cho kênh gốc.
- Người dùng đăng nhập có thêm: danh sách xem sau, lịch sử, "xem tiếp" từ vị trí đã dừng.

**Nguyên tắc bất di bất dịch**

1. Không tải, lưu trữ lại (re-host) video; không che hay sửa giao diện player YouTube.
2. Không dùng YouTube `search.list` (tốn 100 unit quota). Tìm kiếm trên web = tìm trong DB.
3. Chỉ hiển thị phim có `status = ACTIVE`.
4. Chạy được ở **chế độ demo** khi không có API key nào (dữ liệu seed: phim mở của Blender Studio, CC-BY).

## 2. Công nghệ

| Lớp | Công nghệ |
|---|---|
| Framework | **Next.js 16** (App Router, React 19, Server Components, Server Actions, `cacheComponents`) |
| Ngôn ngữ | TypeScript |
| Giao diện | Tailwind CSS v4, theme tối, tiếng Việt |
| Database | **Prisma 6 + PostgreSQL** (Neon, serverless) |
| Validate | zod (env, form, body API) |
| Dịch vụ ngoài | YouTube Data API v3, YouTube IFrame Player API, TMDB API, Anthropic Messages API (`claude-haiku-5-5`) |
| Kiểm thử | Vitest (unit test các logic thuần, `fetch` được mock) |
| Runtime | Node ≥ 22.12 |

> Next.js 16 khác các bản cũ: `params` là Promise, `src/proxy.ts` thay cho `middleware.ts`...
> Đọc `node_modules/next/dist/docs/` trước khi viết code.

## 3. Kiến trúc tổng thể

```
                        ┌─────────────────────────────┐
   Người xem ──────────▶│  Next.js (App Router)       │
   (trình duyệt)        │  ─ Server Components (trang)│──── đọc ────┐
        │               │  ─ Server Actions (form)    │             ▼
        │  iframe       │  ─ Route Handlers (/api/*)  │      ┌─────────────┐
        ▼               │  ─ proxy.ts (404 thật)      │◀────▶│ PostgreSQL  │
  youtube-nocookie.com  └──────────────┬──────────────┘      │ Neon/Prisma │
  (phát video)                         │                     └─────────────┘
        │ POST /api/progress           │ gọi                       ▲
        └──────────────────────────────┤                           │ ghi
                                       ▼                           │
   Admin (/admin) ─────▶  Sync engine (src/lib/sync) ──────────────┘
   Cron (/api/cron/*) ─▶    │          │           │
   CLI (npm run sync) ─▶    ▼          ▼           ▼
                        YouTube     TMDB API    Anthropic API
                        Data API    (poster,    (tóm tắt
                        v3          thể loại)   tiếng Việt)
```

Ba khối chức năng chính (tương ứng 3 "agent" trong PLAN):

| Khối | Phạm vi | Thư mục chính |
|---|---|---|
| **A. Đồng bộ dữ liệu** | YouTube → Movie, kiểm tra sức khỏe video, làm giàu TMDB/AI, seed, cron, CLI | `src/lib/{youtube,tmdb,ai,sync}`, `src/app/api/cron`, `scripts/`, `prisma/seed.ts` |
| **B. Danh mục & trình phát** | Trang chủ, danh sách/lọc/tìm kiếm, trang phim, thể loại, player | `src/lib/catalog.ts`, `src/app/{movies,genres}`, `src/components/{catalog,player,layout,ui}` |
| **C. Tài khoản & quản trị** | Đăng ký/đăng nhập, session, watchlist, tiến độ xem, trang `/me`, trang `/admin` | `src/lib/auth`, `src/lib/user.ts`, `src/app/{(auth),me,admin,api}`, `src/components/{user,admin}` |

## 4. Cấu trúc thư mục

```
cinetube/
├── prisma/
│   ├── schema.prisma        # Mô hình dữ liệu
│   └── seed.ts              # Thể loại, nguồn + phim demo, tài khoản admin
├── scripts/
│   ├── sync.ts              # CLI: npm run sync [--health | --enrich]
│   └── promote-admin.ts     # CLI: npm run admin:promote -- <email> [--demote]
├── src/
│   ├── proxy.ts             # Trả 404 thật cho /movies/:slug, /genres/:slug không tồn tại
│   ├── app/                 # Routes (App Router)
│   │   ├── page.tsx                     # Trang chủ
│   │   ├── movies/page.tsx              # Danh sách + lọc + tìm kiếm + phân trang
│   │   ├── movies/[slug]/page.tsx       # Trang xem phim
│   │   ├── genres/…                     # Thể loại
│   │   ├── (auth)/login, register       # Đăng nhập / đăng ký
│   │   ├── me/…                         # Hồ sơ, xem sau, lịch sử
│   │   ├── admin/…                      # Tổng quan, nguồn, phim, nhật ký sync
│   │   ├── api/progress, watchlist      # API cho client
│   │   ├── api/auth/logout
│   │   ├── api/cron/sync, health, rss   # Cron (Bearer CRON_SECRET)
│   │   └── sitemap.ts, robots.ts        # SEO
│   ├── components/          # UI theo khối: catalog, player, layout, ui, user, admin
│   └── lib/
│       ├── db.ts            # Prisma client dùng chung
│       ├── env.ts           # Đọc & validate biến môi trường (zod)
│       ├── constants.ts     # Giá trị "enum" (status, role, …)
│       ├── types.ts         # Kiểu dùng chung (MovieCard, SessionUser, SyncResult…)
│       ├── catalog.ts       # Truy vấn danh mục (chỉ ACTIVE)
│       ├── user.ts          # Watchlist, xem tiếp, lịch sử
│       ├── auth/            # Mật khẩu scrypt, session, rate limit, validate, actions
│       ├── youtube/         # Client API, parse URL nguồn, parse duration, bộ lọc video
│       ├── tmdb/            # Client TMDB
│       ├── ai/summary.ts    # Tóm tắt bằng Claude
│       └── sync/            # Engine đồng bộ + logic thuần (plan, health, genres, cron-auth)
├── tests/                   # Vitest: auth/, catalog/, sync/
└── aidd_docs/PLAN.md        # Kế hoạch, hợp đồng module, trạng thái
```

## 5. Mô hình dữ liệu

```
Source 1───n Movie n───n Genre
   │           │
   │           ├──n WatchlistItem n──1 User 1──n Session
   │           └──n WatchProgress n──1 User
   └──n SyncLog
```

| Model | Vai trò | Trường đáng chú ý |
|---|---|---|
| `Source` | Kênh/playlist trong whitelist | `type` (CHANNEL/PLAYLIST), `youtubeId`, `uploadsPlaylistId`, `enabled`, `lastSyncedAt` |
| `Movie` | Một video YouTube được coi là phim | `youtubeId`, `slug` (duy nhất, bỏ dấu), `status` (ACTIVE/HIDDEN/REMOVED), `hiddenByAdmin`, `embeddable`, `blockedRegions` (JSON), thông tin TMDB/AI (tùy chọn) |
| `Genre` | Thể loại tiếng Việt | `slug`, `name` |
| `User` | Tài khoản | `role` (USER/ADMIN), `passwordHash` dạng `scrypt$<salt>$<hash>` |
| `Session` | Phiên đăng nhập | `id` = token ngẫu nhiên trong cookie `ct_session`, TTL 30 ngày |
| `WatchlistItem` | Danh sách xem sau | khóa chính `(userId, movieId)` |
| `WatchProgress` | Vị trí xem dở | `positionSec`, `durationSec`; ≥ 95% coi như đã xem xong |
| `SyncLog` | Nhật ký mỗi lần chạy | `kind` (SOURCE/HEALTH_CHECK/ENRICH), `added/updated/hidden`, `error` |
| `Series` | Bộ phim AI nhiều tập (Phase 3) | `slug`, `title`, `aliases` (JSON tên khác, dùng để so khớp), `status` (ONGOING/COMPLETED), `ageWarning`, `hiddenByAdmin` + `takedownReason` |

Phase 3 (phim AI nhiều tập, chi tiết ở [aidd_docs/PLAN-ai-series.md](aidd_docs/PLAN-ai-series.md)) thêm:

- `Source.kind`: `MOVIE` (phim lẻ, chỉ kênh chính chủ) hoặc `AI_SERIES` (được nhận kênh lồng tiếng lại, chỉ nhúng,
  ghi nguồn). Kèm `minDurationSec` (mặc định 300 giây cho AI_SERIES), `numberingStyle` (`PART_EPISODE` kiểu
  "Phần 5 - Tập 7", `SEASON_PART` kiểu "Mùa 5 - Phần 7"), `ageWarning`.
- `Movie.seriesId` (→ `Series`), `videoKind` (`MOVIE` | `EPISODE` | `SEASON` | `COMPILATION` | `STANDALONE`),
  `seasonFrom/seasonTo/episodeFrom/episodeTo`, `seriesMatch` (`AUTO` = hệ thống đoán, `CONFIRMED` = admin duyệt,
  `REJECTED` = loại), `takedownReason`.
- GĐ2: `Movie.seriesGuessBy` (`ALIAS` | `AI`, cách đoán bộ), `Movie.seriesConfirmedAt` (lúc tập được công khai);
  `SeriesFollow(userId, seriesId, lastSeenAt)` cho "Theo dõi" và nhãn "N tập mới".
- GĐ3: `PushEndpoint(userId, endpoint, p256dh, auth)` (mỗi thiết bị bật thông báo, tối đa 10/người) và
  `Movie.pushNotifiedAt` (đã gửi web push cho tập này).
- Danh mục phim lẻ chỉ lấy `videoKind = MOVIE`. Tập phim AI chỉ công khai khi `status = ACTIVE`,
  `seriesMatch = CONFIRMED` và bộ phim không bị gỡ (`watchableOnly` trong `src/lib/catalog.ts`).

Các giá trị "enum" là chuỗi (giữ từ thời SQLite), khai báo trong [src/lib/constants.ts](src/lib/constants.ts).

## 6. Các workflow chính

### 6.1 Thêm nguồn (admin)

1. Admin dán URL vào `/admin/sources`: `/channel/UC…`, `/@handle`, `/user/…`, `?list=PL…`, URL video hoặc id thô.
2. `addSourceAction` → `addSource()` → `parseSourceInput()` nhận dạng loại nguồn.
3. Gọi YouTube (`channels.list` / `playlists.list`, 1 unit) để lấy tiêu đề, ảnh và playlist "uploads" của kênh.
4. Tạo bản ghi `Source`. Nguồn trùng thì báo lỗi tiếng Việt.

### 6.2 Đồng bộ phim (`syncSource`)

Kích hoạt bằng nút **Đồng bộ ngay**, `npm run sync` hoặc `GET /api/cron/sync`.

```
Source ──▶ xác định playlist (playlist chính nó, hoặc "uploads" của kênh)
       ──▶ quét id video (playlistItems.list, 1 unit / 50 video)
             • kênh: dừng sớm khi cả một trang không có gì mới
               (đã có trong DB, hoặc đăng trước lastSyncedAt − 7 ngày)
             • ?full=1 / fullScan: quét toàn bộ (nên chạy hằng tuần)
       ──▶ planVideoFetch: lấy chi tiết mọi id MỚI + tối đa 200 id cũ để làm mới
       ──▶ videos.list theo lô 50
       ──▶ evaluateVideo (bộ lọc):
             public · cho phép nhúng · không bị chặn ở APP_REGION
             · dài ≥ MIN_MOVIE_DURATION_MIN · không phải livestream · đã xử lý xong
       ──▶ upsert Movie (WRITE_CONCURRENCY = 6 lệnh ghi song song, id mới trước):
             • mới & đạt → tạo, status ACTIVE, slug duy nhất
             • đã có     → cập nhật tiêu đề/ảnh/lượt xem + quyết định status (decideHealth)
             • quá SYNC_TIME_BUDGET_MS (200 s) → ngừng ghi, phần còn lại báo `remaining`
       ──▶ ghi SyncLog; cập nhật lastSyncedAt (trừ khi lần quét bị cắt do vượt 20 000 mục
           hoặc còn video chưa kịp ghi — lần sau quét lại toàn bộ, id đã có được bỏ qua)
```

Vercel dừng hàm ở 300 giây, nên lần đồng bộ đầu của kênh rất lớn có thể cần bấm "Đồng bộ ngay" 2–3 lần;
mỗi lần kết thúc gọn và báo số video còn lại thay vì treo.

`syncAllSources` chạy lần lượt từng nguồn đang bật và dừng ngay nếu gặp lỗi hết quota.

### 6.3 Kiểm tra sức khỏe (`checkMoviesHealth`)

Chạy bằng `npm run sync -- --health` hoặc `GET /api/cron/health`. Mỗi lần kiểm tra 200 phim lâu chưa được kiểm tra
nhất, nên chạy nhiều lần sẽ quay vòng hết danh mục.

| Tình trạng video trên YouTube | Kết quả |
|---|---|
| Bị xóa | `REMOVED` |
| Riêng tư / tắt nhúng / bị chặn ở vùng `APP_REGION` | `HIDDEN` |
| Đã sửa xong (trước đó bị hệ thống tự ẩn) | trở lại `ACTIVE` |
| Admin ẩn thủ công (`hiddenByAdmin = true`) | chỉ cập nhật cờ, **không bao giờ** tự đổi status |

Logic nằm ở hàm thuần `decideHealth` trong [src/lib/sync/health.ts](src/lib/sync/health.ts), dùng chung cho sync và health check.

### 6.4 Làm giàu thông tin (`enrichMovies`)

Chạy bằng `npm run sync -- --enrich`, hoặc tự chạy sau `/api/cron/sync`.

- **TMDB** (cần `TMDB_API_KEY`): tìm theo tiêu đề (+ năm), gán poster, backdrop, overview, năm, quốc gia, điểm
  và thể loại. Không ghi đè dữ liệu đã có. Không tìm thấy thì đặt `tmdbId = 0` để khỏi tìm lại mãi.
- **AI** (cần `ANTHROPIC_API_KEY`): tóm tắt tiếng Việt cho phim ACTIVE chưa có `aiSummary`, ưu tiên phim nhiều lượt xem.
- Thiếu key thì bỏ qua êm. Key sai hoặc bị giới hạn tốc độ (429) thì dừng lượt đó.

### 6.5 Xem phim

1. Người dùng vào `/movies/[slug]`. Trước đó `proxy.ts` đã kiểm tra slug tồn tại, nếu không thì trả HTTP 404 thật.
2. Server component lấy phim (`getMovieBySlug`), phim liên quan, trạng thái watchlist và vị trí xem tiếp (`getResumePosition`).
3. `YouTubePlayer` (client) nạp IFrame Player API trên `youtube-nocookie.com` và bắt đầu tại `startAt`.
4. Nếu đã đăng nhập, gửi `POST /api/progress {movieId, positionSec, durationSec}` mỗi 15 giây, khi pause, khi hết phim,
   khi rời trang (`sendBeacon`) và khi chuyển trang trong app (`fetch keepalive`). Chỉ gửi sau khi video thực sự bắt đầu
   phát, để không ghi đè vị trí đã lưu về 0.
5. Video lỗi (bị xóa, tắt nhúng…) thì thay iframe bằng thông báo tiếng Việt kèm link mở trên YouTube.

### 6.5b Phim AI nhiều tập (Phase 3)

```
Sync nguồn AI_SERIES ──▶ bộ lọc (≥ minDurationSec, mặc định 5 phút)
   ──▶ parseEpisodeTitle (src/lib/series/parse.ts): loại video + mùa/tập + tên bộ đoán được
   ──▶ matchSeries với Series.title/aliases ──▶ gán seriesId, seriesMatch = AUTO
   ──▶ (GĐ2) chưa khớp: Claude Haiku gợi ý bộ (seriesGuessBy = AI, chỉ là gợi ý)
   ──▶ (GĐ2) tự xác nhận tập khớp alias nối tiếp tập đã duyệt (auto-confirm.ts)
   ──▶ admin duyệt phần còn lại ở /admin/series/review ──▶ CONFIRMED (+ seriesConfirmedAt) ──▶ /series, /series/[slug]
```

- **RSS mỗi giờ** (`checkRssFeeds`, `GET /api/cron/rss`, GitHub Actions `rss-cron.yml`): đọc RSS của mọi nguồn đang bật,
  nhập video chưa có. Không đổi `lastSyncedAt`; đồng bộ đầy đủ hằng ngày vẫn chạy.
  **Kích hoạt theo lượt truy cập** (`src/lib/sync/lazy-cron.ts`): `<LazyCronPing />` trong layout gửi `POST /api/tick`
  (tối đa 10 phút/lần mỗi trình duyệt); route giành lượt bằng một câu upsert có điều kiện trên bảng `CronState`
  (khóa `rss`, ≥ 55 phút từ lần trước, an toàn giữa nhiều instance) rồi chạy RSS + push trong `after()`.
  Không cần dịch vụ ngoài; `/api/cron/rss` vẫn dùng được và cũng ghi `CronState` để không chạy trùng.
- **Theo dõi bộ** (`SeriesFollow`, `/api/follow`, `src/lib/series/follow.ts`): hàng "Bộ bạn đang theo dõi" ở trang chủ,
  nhãn "N tập mới" = tập có `seriesConfirmedAt` sau `lastSeenAt`; mở trang bộ thì đặt lại `lastSeenAt`.
- **Thông báo web push** (GĐ3, `src/lib/push/**`, `public/sw.js`, `/api/push`): người dùng bật trên từng thiết bị
  (nút cạnh "Theo dõi" ở trang bộ, hoặc `/me/following`). Sau `/api/cron/rss` và `/api/cron/sync`, `notifyNewEpisodes`
  lấy các tập công khai chưa báo (`Movie.pushNotifiedAt` null), đánh dấu trước rồi gửi **một thông báo mỗi bộ** cho mọi
  thiết bị của người theo dõi; chỉ báo tập đăng trong 3 ngày (duyệt lô tập cũ không gây spam). Endpoint chỉ được là
  dịch vụ push của trình duyệt (FCM, Mozilla, Apple, WNS), endpoint hết hạn (404/410) tự bị xóa. Cần `VAPID_*`.
- **Lịch ra tập** (GĐ3, `src/lib/series/schedule.ts`): từ ngày đăng đầu tiên của mỗi tập trong 60 ngày gần nhất, đoán
  "Hằng ngày" / "Thứ 3, Thứ 6 hằng tuần" / "Khoảng N ngày một lần", giờ thường đăng và ngày dự kiến tập sau (giờ Việt
  Nam). Hiện ở trang bộ đang ra; im lặng quá lâu thì không hiện.
- **Thêm nguồn hàng loạt** (GĐ3, `/admin/sources` → "Thêm nhiều nguồn cùng lúc"): tối đa 30 dòng, dùng chung cài đặt,
  chỉ tạo nguồn (không đồng bộ ngay), báo kết quả từng dòng.

- Tạo/sửa bộ phim hoặc đổi kiểu đánh số của nguồn sẽ chạy lại `reparseUnreviewed` (chỉ video AUTO/chưa duyệt).
- `groupEpisodes` (src/lib/series/group.ts) gom theo (mùa, tập): bản chính = nhiều lượt xem nhất, các bản khác
  là dự phòng; bản gộp/trọn mùa nằm ở mục "Xem liền mạch". Tập lẻ không có số mùa tính là mùa 1.
- Trang xem tập vẫn là `/movies/[slug]`: có `EpisodeRail` (tập trước/sau, các tập lân cận) và thẻ đếm ngược
  10 giây sang tập sau hiện **dưới** player (không phủ iframe), kèm "Đăng ký kênh" và link chính sách bản quyền.
- **Gỡ theo khiếu nại** (`takedownAction`): video → `HIDDEN` + `hiddenByAdmin` + `takedownReason`; bộ phim →
  `Series.hiddenByAdmin`; nguồn → tắt nguồn và ẩn mọi video của nguồn. Trang `/ban-quyen` hướng dẫn gửi khiếu nại
  qua `CONTACT_EMAIL`.

### 6.6 Tài khoản & cá nhân hóa

- **Đăng ký / đăng nhập**: Server Actions + zod. Mật khẩu hash scrypt (`node:crypto`), so sánh bằng `timingSafeEqual`.
  Đăng nhập sai 5 lần trong 15 phút (theo email) thì bị khóa tạm. Bộ đếm lưu ở bảng `LoginAttempt` trong Postgres,
  tăng bằng một câu `INSERT … ON CONFLICT` nên mọi instance trên Vercel dùng chung và không đếm sót khi đồng thời.
- **Session**: token ngẫu nhiên 32 byte lưu trong bảng `Session` và cookie `ct_session`
  (httpOnly, sameSite=lax, secure khi chạy production). `getCurrentUser()` dùng React `cache()` nên mỗi request chỉ truy vấn một lần.
- **Phân quyền**: `requireUser()` chuyển về `/login?next=…`; `requireAdmin()` dùng cho mọi trang và action admin.
  Đăng ký luôn tạo USER; quyền ADMIN chỉ cấp qua seed hoặc `npm run admin:promote`.
- **Watchlist**: `POST/DELETE /api/watchlist {movieId}` → `{inList}`. Nút cập nhật giao diện ngay (optimistic),
  chưa đăng nhập thì chuyển sang trang login.
- **Trang `/me`**: xem sau, lịch sử (có thể xóa từng mục), hàng "Xem tiếp" trên trang chủ.

### 6.7 Quản trị (`/admin`)

| Trang | Chức năng |
|---|---|
| `/admin` | Số phim, số nguồn, lần sync gần nhất, banner "chế độ demo" khi chưa có `YOUTUBE_API_KEY` |
| `/admin/sources` | Thêm nguồn, bật/tắt, đồng bộ ngay |
| `/admin/movies` | Tìm phim, ẩn/hiện thủ công (đặt `hiddenByAdmin`) |
| `/admin/logs` | Xem `SyncLog` |
| `/admin/series` | Danh sách bộ phim AI, tạo bộ (tên chuẩn + tên khác); `/admin/series/[id]` sửa bộ, bỏ duyệt/gỡ từng video, gỡ cả bộ |
| `/admin/series/review` | Hàng chờ duyệt tập phim AI (lọc theo nguồn/đề xuất, sửa mùa/tập/loại, xác nhận hàng loạt) |

Sau mỗi thay đổi, action gọi `expireCatalogNow()` (xóa cache danh mục) rồi `revalidatePath("/", "layout")` để làm mới giao diện.

### 6.8 Cache danh mục & hiệu năng

- Server Vercel chạy ở `sin1` (Singapore, `vercel.json` → `regions`), cùng vùng với Neon (`ap-southeast-1`).
  Đổi vùng DB thì phải đổi `regions` theo, nếu không mỗi truy vấn tốn thêm ~200 ms đi về.
- Trang công khai đọc danh mục qua `src/lib/catalog-cache.ts`: các hàm `"use cache"` gắn tag `catalog`
  (`cacheLife`: làm mới tối đa 10 phút một lần). Nhờ vậy trang chủ, danh sách, thể loại, Header nằm sẵn trong
  HTML prerender; chỉ phần riêng từng người (xem tiếp, theo dõi, xem sau) còn đọc DB theo request. Tìm kiếm có `q` không cache.
- **Mọi chỗ ghi làm thay đổi trang công khai phải xóa cache**: Server Action gọi `expireCatalogNow()`; Route Handler /
  `after()` gọi `expireCatalog()` (đã có ở `/api/cron/{sync,health,rss}` và `/api/tick`). CLI `npm run sync`
  không xóa được cache — trang tự cập nhật sau tối đa 10 phút.
- `src/proxy.ts` không dùng được `"use cache"` nên vẫn tra slug trực tiếp (một truy vấn theo index).

## 7. API & điểm vào

| Điểm vào | Mô tả | Bảo vệ |
|---|---|---|
| `POST /api/progress` | Lưu tiến độ xem → 204 | Cần đăng nhập (401) |
| `POST/DELETE /api/watchlist` | Thêm/bỏ xem sau → `{inList}` | Cần đăng nhập (401) |
| `POST /api/auth/logout` | Đăng xuất | — |
| `GET /api/cron/sync[?full=1]` | Đồng bộ mọi nguồn + enrich | `Authorization: Bearer $CRON_SECRET` |
| `GET /api/cron/health` | Kiểm tra sức khỏe video | `Authorization: Bearer $CRON_SECRET` |
| `GET /api/cron/rss` | Đọc RSS mọi nguồn, nhập video mới (mỗi giờ qua GitHub Actions) | `Authorization: Bearer $CRON_SECRET` |
| `POST /api/tick` | Lượt truy cập kích hoạt RSS nền, tối đa 1 lần / 55 phút (202 = đã chạy, 204 = chưa đến lượt) | Công khai |
| `POST/DELETE /api/follow` | Theo dõi / bỏ theo dõi bộ phim `{seriesId}` | Đăng nhập |
| `POST/DELETE /api/push` | Lưu / xóa đăng ký web push của thiết bị (`PushSubscription.toJSON()`) | Đăng nhập |
| `npm run push:keys` | Tạo cặp khóa VAPID cho web push | Chạy một lần |
| `npm run sync [-- --health / --enrich]` | CLI tương đương cron | Chạy local |
| `/sitemap.xml`, `/robots.txt` | SEO, dựa trên `SITE_URL` | — |

`CRON_SECRET` phải dài ít nhất 16 ký tự; để trống thì cron bị tắt.

## 8. Cấu hình (`.env`)

| Biến | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|
| `DATABASE_URL` | ✅ | — | Chuỗi kết nối Neon **pooled** (host có `-pooler`), dùng khi app chạy |
| `DATABASE_URL_UNPOOLED` | ✅ | — | Chuỗi kết nối Neon **trực tiếp**, Prisma dùng cho `db push` |
| `YOUTUBE_API_KEY` | | trống = demo | Đồng bộ từ YouTube |
| `TMDB_API_KEY` | | | Poster, thể loại, điểm |
| `ANTHROPIC_API_KEY` | | | Tóm tắt AI tiếng Việt; Claude Haiku gợi ý bộ cho video phim AI chưa khớp |
| `CONTACT_EMAIL` | | trống | Email nhận khiếu nại bản quyền, hiện ở `/ban-quyen` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | | trống = tắt | Khóa web push (`npm run push:keys`); đổi khóa làm mất mọi đăng ký cũ |
| `VAPID_SUBJECT` | | `mailto:CONTACT_EMAIL` | Liên hệ cho dịch vụ push: `mailto:` hoặc `https://` |
| `MIN_MOVIE_DURATION_MIN` | | 40 | Bỏ qua video ngắn hơn (trailer, clip) |
| `APP_REGION` | | VN | Quốc gia dùng để kiểm tra chặn vùng |
| `CRON_SECRET` | | trống = tắt | Secret cho `/api/cron/*` |
| `SITE_URL` | | `http://localhost:3000` | Link canonical, sitemap |

Env được validate bằng zod trong [src/lib/env.ts](src/lib/env.ts) và chỉ dùng ở server.

## 9. Workflow phát triển

### Cài đặt & chạy

```bash
# Node 22 (máy mặc định Node 16)
nvm use 22.23.5                      # PowerShell
# hoặc Git Bash: export PATH="/c/Users/addmin/AppData/Local/nvm/v22.23.5:$PATH"

npm install                          # tự chạy prisma generate
npm run db:push                      # tạo/cập nhật schema trên Neon
npm run db:seed                      # dữ liệu demo + admin@cinetube.local / admin123
npm run dev                          # http://localhost:3000
```

### Quy ước code

- Mặc định dùng Server Component; chỉ thêm `"use client"` khi cần tương tác (player, form, nút).
- Chỉ truy cập DB ở server (`src/lib/*`, Server Actions, Route Handlers).
- Mọi truy vấn danh mục cho người xem phải lọc `status = ACTIVE` (đã gói sẵn trong `src/lib/catalog.ts`).
- Tách logic thuần (không DB, không mạng) ra file riêng để test dễ, ví dụ `sync/plan.ts`, `sync/health.ts`,
  `youtube/filter.ts`, `catalog.ts#buildMovieWhere`.
- Đổi schema thì sửa `prisma/schema.prisma`, chạy `npm run db:push`, và cập nhật `constants.ts` nếu thêm giá trị "enum".
- Thông báo lỗi cho người dùng viết bằng tiếng Việt.
- Hạn chế thêm dependency mới.
- Giữ nguyên chữ ký các hàm/API trong bảng "Hợp đồng giữa các module" ở PLAN.md; chỉ được thêm export mới.

### Kiểm tra trước khi xong việc

```bash
npm run typecheck   # next typegen + tsc --noEmit
npm test            # vitest run
npm run lint        # eslint
npm run build       # build production
```

Test nằm trong `tests/` theo khối: `auth/` (mật khẩu, validate, quy tắc admin), `catalog/` (dựng query, định dạng),
`sync/` (duration, slug, parse nguồn, bộ lọc, engine, health/enrich).

### Quy trình làm việc

Dự án được xây theo [AI-Driven Dev Framework](https://github.com/ai-driven-dev/framework):
một "master" lập kế hoạch và định nghĩa hợp đồng module (PLAN.md); các agent A/B/C làm song song trong phạm vi
file của mình; master tích hợp; reviewer duyệt rồi sửa theo vòng. Trạng thái hiện tại và việc tiếp theo ghi ở cuối PLAN.md.

## 10. Giới hạn hiện tại & hướng phát triển

- Database đã ở PostgreSQL (Neon); rate limit đăng nhập dùng chung qua bảng `LoginAttempt`. Rate limit hiện chỉ
  theo email, chưa theo IP.
- `package.json` có `overrides` cho `effect` và `deepmerge-ts` (phụ thuộc của Prisma CLI 6) để vá cảnh báo `npm audit`;
  bỏ đi khi nâng lên Prisma 7.
- Cần API key thật (YouTube/TMDB/Anthropic) và danh sách kênh chính chủ để có dữ liệu thật.
- Cần lên lịch cron: `/api/cron/sync` hằng ngày, `?full=1` hằng tuần, `/api/cron/health` định kỳ.
- Quota YouTube mặc định là 10 000 unit/ngày. Thiết kế hiện tại tốn khoảng 1–2 unit cho mỗi 50 video.
