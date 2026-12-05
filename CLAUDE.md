@AGENTS.md

# CineTube — bộ nhớ dự án

Web xem phim tổng hợp phim hợp pháp từ kênh/playlist YouTube chính chủ, phát bằng trình phát nhúng YouTube.
Kế hoạch, hợp đồng module và phân công: `aidd_docs/PLAN.md` (đọc trước khi sửa code).

- Node 22 bắt buộc (máy mặc định Node 16): `export PATH="/c/Users/addmin/AppData/Local/nvm/v22.23.5:$PATH"`.
- Kiểm tra: `npm run typecheck`, `npm test`, `npm run lint`, `npm run build`.
- DB: Prisma 6 + PostgreSQL trên Neon (`prisma/schema.prisma`, `DATABASE_URL` pooled + `DATABASE_URL_UNPOOLED` trong `.env`); đổi schema → `npm run db:push`. Giá trị "enum" ở `src/lib/constants.ts`.
- Không bao giờ tải/re-host video hay che player YouTube; không dùng YouTube `search.list` (tốn 100 unit quota).
- Chỉ hiển thị Movie có `status = ACTIVE`.
