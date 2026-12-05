"use client";
import { useActionState } from "react";
import Link from "next/link";
import { loginAction, registerAction, type AuthFormState } from "@/lib/auth/actions";

const inputClass =
  "w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white placeholder:text-neutral-500 focus:border-red-600 focus:outline-none focus:ring-1 focus:ring-red-600";
const labelClass = "mb-1 block text-sm font-medium text-neutral-300";
const buttonClass =
  "w-full rounded-md bg-red-600 px-4 py-2.5 font-semibold text-white hover:bg-red-500 disabled:cursor-wait disabled:opacity-70";

function withNext(path: string, next: string) {
  return next && next !== "/" ? `${path}?next=${encodeURIComponent(next)}` : path;
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-400">{msg}</p> : null;
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <p role="alert" className="rounded-md border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-300">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          className={inputClass}
          placeholder="ban@example.com"
        />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Mật khẩu
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </div>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
      <p className="text-center text-sm text-neutral-400">
        Chưa có tài khoản?{" "}
        <Link href={withNext("/register", next)} className="font-medium text-red-500 hover:text-red-400">
          Đăng ký
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(registerAction, {});
  const f = state.fields ?? {};
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <p role="alert" className="rounded-md border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-300">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="name" className={labelClass}>
          Tên hiển thị
        </label>
        <input
          id="name"
          name="name"
          autoComplete="nickname"
          required
          minLength={2}
          maxLength={50}
          defaultValue={state.values?.name}
          className={inputClass}
        />
        <FieldError msg={f.name} />
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          className={inputClass}
          placeholder="ban@example.com"
        />
        <FieldError msg={f.email} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Mật khẩu
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
        />
        <FieldError msg={f.password} />
        {!f.password && <p className="mt-1 text-xs text-neutral-500">Ít nhất 8 ký tự.</p>}
      </div>
      <div>
        <label htmlFor="confirm" className={labelClass}>
          Nhập lại mật khẩu
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          className={inputClass}
        />
        <FieldError msg={f.confirm} />
      </div>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
      </button>
      <p className="text-center text-sm text-neutral-400">
        Đã có tài khoản?{" "}
        <Link href={withNext("/login", next)} className="font-medium text-red-500 hover:text-red-400">
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
