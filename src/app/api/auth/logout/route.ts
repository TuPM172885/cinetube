import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth/session";

/** POST /api/auth/logout → 303 to "/". (The UI uses the logoutAction server action; this is for non-JS clients.) */
export async function POST(req: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/", req.url), 303);
}
