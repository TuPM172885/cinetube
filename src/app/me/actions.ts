"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { removeFromHistory } from "@/lib/user";

export async function removeHistoryAction(formData: FormData): Promise<void> {
  const user = await requireUser("/me/history");
  const parsed = z.string().trim().min(1).max(64).safeParse(formData.get("movieId"));
  if (!parsed.success) return;
  await removeFromHistory(user.id, parsed.data);
  refresh();
}
