"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/constants";
import { hashPassword, verifyPassword, getDummyHash } from "./password";
import { createSession, destroySession } from "./session";
import { fieldErrors, loginSchema, registerSchema, safeNextPath } from "./validation";
import { clearLoginFailures, isLoginLocked, recordLoginFailure } from "./rate-limit";

export type AuthFormState = {
  error?: string;
  fields?: Record<string, string>;
  values?: { email?: string; name?: string };
};

const GENERIC_LOGIN_ERROR = "Email hoặc mật khẩu không đúng";

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const next = safeNextPath(formData.get("next"));
  const rawEmail = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email: rawEmail, password: formData.get("password") ?? "" });
  if (!parsed.success) {
    return { error: GENERIC_LOGIN_ERROR, values: { email: rawEmail } };
  }
  const { email, password } = parsed.data;

  if (await isLoginLocked(email)) {
    return { error: "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 15 phút.", values: { email } };
  }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  // Always run scrypt so response time doesn't reveal whether the email exists.
  const ok = verifyPassword(password, user?.passwordHash ?? getDummyHash()) && !!user;
  if (!ok || !user) {
    await recordLoginFailure(email);
    return { error: GENERIC_LOGIN_ERROR, values: { email } };
  }

  await clearLoginFailures(email);
  await createSession(user.id);
  revalidatePath("/", "layout");
  redirect(next);
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const next = safeNextPath(formData.get("next"));
  const values = { email: String(formData.get("email") ?? ""), name: String(formData.get("name") ?? "") };
  const parsed = registerSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    confirm: formData.get("confirm") ?? "",
  });
  if (!parsed.success) {
    return { error: "Vui lòng kiểm tra lại thông tin.", fields: fieldErrors(parsed.error), values };
  }
  const { name, email, password } = parsed.data;

  let userId: string;
  try {
    const user = await db.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        // Never ADMIN here: the email is unverified. Promote with `npm run admin:promote -- <email>`.
        role: ROLE.USER,
      },
      select: { id: true },
    });
    userId = user.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "Email này đã được đăng ký.", fields: { email: "Email này đã được đăng ký." }, values };
    }
    throw e;
  }

  await createSession(userId);
  revalidatePath("/", "layout");
  redirect(next);
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}
