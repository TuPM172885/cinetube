"use client";
import { useActionState, useState, type ComponentProps } from "react";
import Link from "next/link";
import { loginAction, registerAction, type AuthFormState } from "@/lib/auth/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, describedBy } from "@/components/ui/Input";
import { AlertIcon } from "@/components/ui/Icons";

function withNext(path: string, next: string) {
  return next && next !== "/" ? `${path}?next=${encodeURIComponent(next)}` : path;
}

function FormError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
      <AlertIcon width={16} height={16} className="mt-0.5 shrink-0" />
      {msg}
    </p>
  );
}

const EyeIcon = ({ off }: { off: boolean }) => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off ? <path d="M3 3l18 18" /> : null}
  </svg>
);

/** Password field with a show/hide toggle (the toggle never submits the form). */
function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="pr-11" />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        aria-pressed={shown}
        className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-white/10 hover:text-foreground"
      >
        <EyeIcon off={shown} />
      </button>
    </div>
  );
}

const switchLink = "font-semibold text-accent hover:text-accent-strong";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormError msg={state.error} />
      <Field id="email" label="Email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          placeholder="ban@example.com"
        />
      </Field>
      <Field id="password" label="Mật khẩu">
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" loading={pending} size="lg" className="w-full">
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </Button>
      <p className="text-center text-sm text-muted">
        Chưa có tài khoản?{" "}
        <Link href={withNext("/register", next)} className={switchLink}>
          Đăng ký
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(registerAction, {});
  const f = state.fields ?? {};
  const passwordHint = "Ít nhất 8 ký tự.";
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormError msg={state.error} />
      <Field id="name" label="Tên hiển thị" error={f.name}>
        <Input
          id="name"
          name="name"
          autoComplete="nickname"
          required
          minLength={2}
          maxLength={50}
          defaultValue={state.values?.name}
          aria-invalid={f.name ? true : undefined}
          aria-describedby={describedBy("name", { error: f.name })}
        />
      </Field>
      <Field id="email" label="Email" error={f.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          placeholder="ban@example.com"
          aria-invalid={f.email ? true : undefined}
          aria-describedby={describedBy("email", { error: f.email })}
        />
      </Field>
      <Field id="password" label="Mật khẩu" error={f.password} hint={passwordHint}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={f.password ? true : undefined}
          aria-describedby={describedBy("password", { error: f.password, hint: passwordHint })}
        />
      </Field>
      <Field id="confirm" label="Nhập lại mật khẩu" error={f.confirm}>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          required
          aria-invalid={f.confirm ? true : undefined}
          aria-describedby={describedBy("confirm", { error: f.confirm })}
        />
      </Field>
      <Button type="submit" loading={pending} size="lg" className="w-full">
        {pending ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
      </Button>
      <p className="text-center text-sm text-muted">
        Đã có tài khoản?{" "}
        <Link href={withNext("/login", next)} className={switchLink}>
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
