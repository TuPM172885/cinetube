// CLI for the sync engine.
//   npm run sync                      sync all enabled sources, then enrich (TMDB/AI) if keys exist
//   npm run sync -- --source <id>     sync one source
//   npm run sync -- --full            channels: scan the whole uploads playlist (no newest-first early stop)
//   npm run sync -- --health [--limit 200]
//   npm run sync -- --enrich [--limit 50]
import { existsSync } from "node:fs";
import path from "node:path";

function loadEnv() {
  const file = path.resolve(process.cwd(), ".env");
  if (existsSync(file)) process.loadEnvFile(file);
}

function argValue(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i >= 0) return args[i + 1];
  const eq = args.find((a) => a.startsWith(`${name}=`));
  return eq?.slice(name.length + 1);
}

type Result = { sourceId: string | null; added: number; updated: number; hidden: number; skipped: number; error?: string };

function printResult(label: string, r: Result) {
  const line = `${label}: +${r.added} mới, ${r.updated} cập nhật, ${r.hidden} ẩn, ${r.skipped} bỏ qua`;
  if (r.error) console.error(`✗ ${line}\n  Lỗi: ${r.error}`);
  else console.log(`✓ ${line}`);
}

async function main() {
  loadEnv();
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log("Dùng: npm run sync [-- --source <id> [--full] | --full | --health [--limit N] | --enrich [--limit N]]");
    return 0;
  }
  // Imported after .env is loaded: src/lib/env.ts validates process.env at import time.
  const sync = await import("../src/lib/sync");
  const { db } = await import("../src/lib/db");
  const limitArg = argValue(args, "--limit");
  const limit = limitArg ? Number(limitArg) : undefined;
  if (limitArg && (!Number.isInteger(limit) || limit! <= 0)) {
    console.error(`--limit không hợp lệ: ${limitArg}`);
    return 1;
  }

  let failed = false;
  try {
    if (args.includes("--enrich")) {
      if (!sync.isTmdbConfigured() && !sync.isAiConfigured()) {
        console.log("Chưa cấu hình TMDB_API_KEY / ANTHROPIC_API_KEY — bỏ qua bước làm giàu dữ liệu.");
        return 0;
      }
      const r = await sync.enrichMovies(limit ?? 50);
      printResult("Làm giàu dữ liệu", r);
      return r.error ? 1 : 0;
    }

    if (!sync.isYoutubeConfigured()) {
      console.log(`[demo mode] ${sync.DEMO_MODE_MESSAGE}`);
      console.log("Không có YOUTUBE_API_KEY (no key) — không gọi YouTube API. Kết thúc.");
      return 0;
    }

    if (args.includes("--health")) {
      const r = await sync.checkMoviesHealth(limit ?? 200);
      printResult("Kiểm tra sức khỏe phim", r);
      return r.error ? 1 : 0;
    }

    const sourceId = argValue(args, "--source");
    const fullScan = args.includes("--full");
    const results = sourceId ? [await sync.syncSource(sourceId, { fullScan })] : await sync.syncAllSources({ fullScan });
    if (results.length === 0) console.log("Chưa có nguồn nào được bật. Thêm nguồn trong /admin/sources.");
    const sources = await db.source.findMany({ select: { id: true, title: true } });
    const titles = new Map(sources.map((s) => [s.id, s.title]));
    for (const r of results) {
      printResult(r.sourceId ? `Nguồn "${titles.get(r.sourceId) ?? r.sourceId}"` : "Đồng bộ", r);
      if (r.error) failed = true;
    }

    if (sync.isTmdbConfigured() || sync.isAiConfigured()) {
      printResult("Làm giàu dữ liệu", await sync.enrichMovies(limit ?? 50));
    }
    return failed ? 1 : 0;
  } finally {
    await db.$disconnect();
  }
}

main().then(
  (code) => process.exit(code),
  (e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
