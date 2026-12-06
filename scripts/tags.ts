// Label every AI series from its titles (keywords; Claude Haiku for a missing "world" label when
// ANTHROPIC_API_KEY is set). Series an admin labelled by hand are left alone.
//   npm run tags                 re-tag all series
//   npm run tags -- --no-ai      keywords only
//   npm run tags -- --ai-limit 50
import { existsSync } from "node:fs";
import path from "node:path";

async function main() {
  const file = path.resolve(process.cwd(), ".env");
  if (existsSync(file)) process.loadEnvFile(file);
  const args = process.argv.slice(2);
  const i = args.indexOf("--ai-limit");
  const aiLimit = i >= 0 ? Number(args[i + 1]) : undefined;
  // Imported after .env is loaded: src/lib/env.ts validates process.env at import time.
  const { retagSeries } = await import("../src/lib/series/tagging");
  const { db } = await import("../src/lib/db");
  try {
    const r = await retagSeries(undefined, { ai: !args.includes("--no-ai"), aiLimit });
    console.log(
      `✓ ${r.series} bộ: ${r.tagged} có nhãn, ${r.aiGuessed} nhãn bối cảnh nhờ AI, bỏ qua ${r.skippedAdmin} bộ admin chọn tay.`,
    );
    return 0;
  } finally {
    await db.$disconnect();
  }
}

main().then((code) => process.exit(code), (e) => {
  console.error(e);
  process.exit(1);
});
