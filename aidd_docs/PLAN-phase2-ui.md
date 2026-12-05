# CineTube — Phase 2: Nâng cấp giao diện

> Tiếp nối [PLAN.md](PLAN.md) (MVP đã xong, review approve, 166 test xanh).
> Nhánh làm việc: `feat/ui-upgrade`. Giữ nguyên mọi quy ước chung và hợp đồng module của PLAN.md.

## 1. Hiện trạng (khảo sát 2026-12-05, desktop 800px + đọc code)

**Đang tốt:** theme tối "rạp phim" vàng gold, hero full-bleed, hàng phim cuộn ngang, skeleton/Suspense,
a11y khá (focus-visible, aria, reduced-motion), form lọc chạy không cần JS.

**Vấn đề cần sửa**

| # | Vấn đề | Nơi |
|---|---|---|
| P1 | **Hai hệ màu lệch nhau**: khu catalog dùng token (`accent` gold, `surface`, `muted`), còn auth/me/admin dùng `neutral-*`, `red-600` (nút "Đăng ký" đỏ ngay trên header). ~190 chỗ trong 20 file. | `components/user/**`, `components/admin/**`, `app/admin/**`, `app/me/**` |
| P2 | Không có bộ UI primitive dùng chung (button/input/badge/card bị copy class khắp nơi). | toàn bộ |
| P3 | Header ở 768–1024px: nav bị xuống dòng ("Trang / chủ"), không đánh dấu trang đang mở, mobile chỉ có hàng link cuộn ngang. | `layout/Header.tsx` |
| P4 | Thẻ phim: khi không có poster TMDB (đa số phim YouTube), ảnh 16:9 bị ép vào khung 2:3 + nền mờ → trông nhòe, thiếu thông tin. | `catalog/MovieImage.tsx`, `MovieCardItem.tsx` |
| P5 | Hàng phim không có nút ‹ › cho chuột/desktop; hero chỉ 1 phim tĩnh. | `MovieRow.tsx`, `Hero.tsx` |
| P6 | Trang xem phim còn đơn điệu: không có backdrop, không chế độ rạp (theater), không chia sẻ, không có "tập/phim tiếp theo". | `app/movies/[slug]` |
| P7 | Admin: bảng/thống kê thô, không có phản hồi (toast) sau thao tác. | `app/admin/**` |
| P8 | Thiếu favicon/OG image/brand riêng (vẫn là favicon và svg mặc định của Next). | `src/app/favicon.ico`, `public/` |

## 2. Mục tiêu & ràng buộc

- Một design system duy nhất (token + primitive), áp cho **mọi** trang.
- Trải nghiệm kiểu nền tảng xem phim hiện đại: hero carousel, thẻ phim giàu thông tin, trang xem phim "điện ảnh".
- Mobile-first: 360px → 1440px+, không vỡ layout ở breakpoint nào.
- **Giữ nguyên ràng buộc pháp lý**: không phủ/che/sửa iframe YouTube, không tự vẽ control lên player,
  hiển thị nguồn kênh gốc rõ ràng.
- Không thêm dependency trừ khi thật cần (carousel/animation tự viết bằng CSS scroll-snap + `IntersectionObserver`).
- Giữ a11y hiện có: focus-visible, `prefers-reduced-motion`, chạy được không cần JS ở trang danh sách.
- Không đổi schema DB, không đổi hợp đồng API/module.

## 3. Bảng task

Thứ tự: **Vòng 0 (Master) phải xong trước**, sau đó A/B/C chạy song song.

### Vòng 0 — Master: Design system
Sở hữu thêm: `src/components/ui/**`, `src/app/globals.css`.
- M1 Mở rộng token trong `globals.css` (`@theme`): thang màu semantic (`success`, `warning`, `danger`, `info`),
  `border`/`ring`, radius, shadow, thang chữ (display/title/body/caption), easing + duration.
- M2 Primitive trong `src/components/ui/`: `Button` (primary/secondary/ghost/danger, sizes, `asChild`-style cho Link),
  `Input`, `Select`, `Badge`/`Chip`, `Card`, `Tabs`, `Toast` (client, không thư viện), `Tooltip` đơn giản, `Spinner`.
- M3 Trang `/dev/ui` (chỉ chạy khi `NODE_ENV !== "production"`) liệt kê mọi primitive để kiểm tra trực quan.
- M4 Brand: favicon + icon app (SVG logo cuộn phim gold), `opengraph-image` mặc định, xóa svg mẫu trong `public/`.

### Agent B — Catalog & trình phát
- B9 Header mới: nav không xuống dòng ở mọi breakpoint, đánh dấu link đang mở (`aria-current`),
  menu mobile dạng drawer, thanh tìm kiếm mở rộng khi focus, header trong suốt khi ở đầu trang chủ rồi đặc dần khi cuộn.
- B10 Hero carousel: 3–5 phim nổi bật, tự chuyển 8s (dừng khi hover/focus/reduced-motion), chấm điều hướng + phím ←/→.
  Cần thêm `getFeaturedMovies(n)` trong `catalog.ts`.
- B11 Thẻ phim 2 biến thể: `poster` (2:3, khi có ảnh TMDB) và `landscape` (16:9, ảnh YouTube nguyên bản, không làm mờ).
  Khi hover/focus trên desktop: phóng nhẹ + hiện năm, thời lượng, thể loại, nút "Xem". Badge "Mới" cho phim < 7 ngày.
- B12 `MovieRow`: nút ‹ › (desktop), hiện/ẩn theo vị trí cuộn; hàng "Top 10" có số thứ hạng lớn.
- B13 `/movies` và `/genres/[slug]`: filter dạng chip (thể loại) + giữ form GET; chuyển đổi xem dạng lưới/danh sách;
  banner thể loại có màu riêng; trang `/genres` dạng ô lưới có ảnh đại diện.
- B14 Trang xem phim: backdrop mờ phía sau player, nút **chế độ rạp** (mở rộng khung, làm tối nền, không đụng iframe),
  nút chia sẻ (Web Share API → fallback copy link), khối "Phim tiếp theo", bố cục 2 cột ở desktop (info | liên quan).
- B15 Footer mới: liên kết thể loại, giới thiệu, ghi chú bản quyền, ghi "Video thuộc quyền sở hữu của kênh YouTube gốc".
- B16 Trạng thái lỗi/trống/404 dùng primitive + minh họa SVG nhẹ.
- B17 Test: logic carousel (index vòng), chọn biến thể thẻ, `getFeaturedMovies`.

### Agent C — Tài khoản, cá nhân hóa & quản trị
- C8 Chuyển toàn bộ `neutral-*`/`red-*` sang token + primitive (P1). Nút "Đăng ký" theo màu accent.
- C9 Login/Register: bố cục 2 cột (ảnh nền từ phim + form), hiện/ẩn mật khẩu, thông báo lỗi bằng primitive.
- C10 `/me`: trang hồ sơ có avatar chữ cái, tab Xem tiếp / Danh sách / Lịch sử, xóa từng mục khỏi lịch sử, toast sau thao tác.
- C11 `WatchlistButton` + `UserDropdown` theo primitive, animation nhỏ khi thêm/bỏ.
- C12 Admin: dashboard thẻ số liệu + biểu đồ cột nhỏ (SVG tự vẽ) số phim theo nguồn/ngày, bảng có tìm kiếm/sắp xếp,
  badge trạng thái, toast sau "Đồng bộ ngay"/ẩn-hiện, sidebar admin thu gọn được.

### Agent A — Hỗ trợ dữ liệu cho giao diện (nhỏ)
- A9 Khi sync, lưu thumbnail chất lượng cao nhất có (`maxres` → `standard` → `high`) để ảnh landscape/hero sắc nét.
- A10 Seed thêm trường cần cho UI mới (nhiều phim có `rating`/`backdropUrl`) để demo carousel/top 10 đẹp.

### Vòng QA — Master + Reviewer
- Q1 Kiểm tra trực quan bằng trình duyệt ở 360 / 768 / 1024 / 1440px, trang: chủ, kho phim, thể loại, xem phim, auth, /me, admin.
- Q2 a11y: điều hướng bàn phím toàn trang, contrast ≥ 4.5:1 cho chữ, reduced-motion tắt carousel/animation.
- Q3 Lighthouse (performance/a11y/SEO) trang chủ và trang xem phim; LCP hero < 2.5s trên local build.
- Q4 `npm run typecheck && npm test && npm run lint && npm run build` sạch; reviewer approve.

## 4. Thứ tự & ước lượng

| Vòng | Việc | Phụ thuộc |
|---|---|---|
| 0 | M1–M4 | — |
| 1 | B9–B17, C8–C12, A9–A10 song song | Vòng 0 |
| 2 | Q1–Q4, sửa theo review | Vòng 1 |

## 5. Quyết định (người dùng chốt 2026-12-05)

1. Thẻ phim không có poster TMDB → **landscape 16:9**.
2. Màu thương hiệu → **giữ gold `#f5b301`**.
3. Theme sáng → **để Phase sau**.
4. Carousel/animation → **tự viết, không thêm thư viện**.

## 6. Trạng thái

| Vòng | Việc | Kết quả |
|---|---|---|
| 0 | M1 token (surface-3, foreground/subtle, line, semantic, accent-foreground, text-display/title/caption, shadow, ease/animate) | xong |
| 0 | M2 `src/components/ui/`: `cx`, `Button`/`ButtonLink`/`buttonClasses`, `Input`/`Textarea`/`Select`/`Field`/`describedBy`, `Badge`/`ChipLink`/`chipClasses`, `Card`/`CardHeader`/`StatCard`, `TabNav`, `Tooltip`, `Spinner`, `ToastProvider`/`useToast` (đã gắn ở root layout); thêm icon Check/Close/Info/Plus/Menu/Share | xong, 11 test mới (`tests/ui/`) |
| 0 | M3 `/dev/ui` (404 ở production) | xong, kiểm tra trên trình duyệt |
| 0 | M4 `app/icon.svg`, `apple-icon.tsx`, `opengraph-image.tsx`, `BrandMark` ở header; xóa favicon + svg mẫu | xong |
| 0 | typecheck / 177 test / lint | sạch; `next build` chưa chạy lại (cổng 3000 đang `next start` dùng `.next`) |
| 1 | A9 (đã có `bestThumbnail`), A10 seed lấy `maxresdefault`/`hq720` + `backdropUrl` | xong (12/13 phim có ảnh 1280×720) |
| 1 | B9 header: `HeaderFrame` (trong suốt trên hero tới khi cuộn), `NavLinks` + `nav-shared.tsx` (`aria-current`), `MobileNav` (`<dialog>`), tìm kiếm mở rộng khi focus, `GenreMenu` mới | xong |
| 1 | B10 `HeroCarousel` (5 phim, 8s, dừng khi hover/focus/tab ẩn/reduced-motion, chấm + ‹ › + ←/→, slide ẩn dùng `inert`), `getFeaturedMovies`/`buildFeaturedQuery`, hàng **Top 10 xem nhiều** | xong |
| 1 | B11 thẻ poster/landscape (`card-variant.ts`, `listVariant`), B12 `RowScroller` nút ‹ › + `MovieRow ranked` | xong |
| 1 | B13 `/movies`: chip thể loại, chuyển Lưới/Danh sách (`?view=list`, `MovieList`, `ViewToggle`); `/genres/[slug]` banner màu theo thể loại + ảnh bìa; `/genres` ô có ảnh (`listGenreCovers`); `CatalogFilters`/`Pagination` dùng primitive | xong |
| 1 | B14 trang xem phim: nền mờ từ ảnh phim, **chế độ rạp** (`WatchStage`: mở rộng khung, làm tối trang phía sau, không phủ iframe, Esc để thoát), nút Chia sẻ (Web Share → copy + toast), cột "Phim tiếp theo" + danh sách gọn | xong |
| 1 | B15 footer 4 cột (thêm link chính sách quyền riêng tư Google), B16 404/lỗi dùng primitive + minh họa SVG | xong |
| 1 | C8 bỏ toàn bộ `neutral-*`/`red-*`/… trong `src/` (0 chỗ còn lại); C9 đăng nhập/đăng ký 2 cột + hiện/ẩn mật khẩu; C10 `/me` có avatar + `TabNav` + xóa lịch sử kèm toast; C11 `WatchlistButton`/`UserDropdown` + toast; C12 dashboard `StatCard` + `BarList` (phim theo nguồn), bảng phim có sắp xếp, toast sau đồng bộ/ẩn-hiện/thêm nguồn | xong. Khác plan: admin dùng tab dạng viên thay cho sidebar thu gọn; bỏ badge "Mới" (cần giờ hiện tại khi render, xung đột `cacheComponents`) |
| 1 | B17 `tests/catalog/ui-helpers.test.ts` (listVariant, wrapIndex/shouldAutoplay, parseView/withView/genreHue, isNavActive, buildFeaturedQuery) | 190 test xanh |
| 1 | QA: typecheck/lint sạch; trình duyệt 375/768/1024/1440 trên trang chủ, kho phim (lưới + danh sách), thể loại, xem phim (chế độ rạp), đăng nhập, /me, admin (tổng quan/phim/nguồn); không tràn ngang | sửa 1 lỗi tràn ngang ở mobile (nhãn sr-only của Top 10) |

Cho Agent B/C: dùng primitive thay vì tự viết class; `useToast()` chỉ dùng trong client component.
