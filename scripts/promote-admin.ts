// Grant or revoke the ADMIN role for an existing account.
//   npm run admin:promote -- <email>            make <email> an ADMIN
//   npm run admin:promote -- <email> --demote   turn <email> back into a USER
// Registration never grants ADMIN (emails are not verified), so this CLI is the only way in.
import { PrismaClient } from "@prisma/client";
import { ROLE } from "../src/lib/constants";

function loadEnv() {
  try {
    process.loadEnvFile(".env");
  } catch {
    // No .env file: rely on the process environment (DATABASE_URL must be set).
  }
}

function usage(): never {
  console.error("Cách dùng: npm run admin:promote -- <email> [--demote]");
  process.exit(2);
}

async function main() {
  loadEnv();
  const args = process.argv.slice(2);
  const demote = args.includes("--demote");
  const positional = args.filter((a) => !a.startsWith("--"));
  if (positional.length !== 1) usage();
  const email = positional[0].trim().toLowerCase();
  if (!email.includes("@")) usage();

  const db = new PrismaClient();
  try {
    const user = await db.user.findUnique({ where: { email }, select: { id: true, role: true } });
    if (!user) {
      console.error(`✗ Không tìm thấy tài khoản với email “${email}”. Hãy đăng ký tài khoản trước.`);
      process.exitCode = 1;
      return;
    }
    const role = demote ? ROLE.USER : ROLE.ADMIN;
    if (user.role === role) {
      console.log(`✓ ${email} đã là ${role}, không có gì thay đổi.`);
      return;
    }
    await db.user.update({ where: { id: user.id }, data: { role } });
    console.log(`✓ Đã đổi quyền của ${email}: ${user.role} → ${role}.`);
    if (demote) console.log("  Lưu ý: phiên đăng nhập hiện tại sẽ mất quyền quản trị ở lần tải trang tiếp theo.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error("✗ Lỗi:", e instanceof Error ? e.message : e);
  process.exit(1);
});
