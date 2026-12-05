// Demo data: standard genres, Blender open-movie sources, ~13 Blender open movies (CC-BY) embedded from
// their official YouTube channels, and a demo admin. Idempotent: safe to run repeatedly (`npm run db:seed`).
//
// Every youtubeId below was verified through YouTube oEmbed (HTTP 200 = exists & embeddable). The seed
// re-checks them when the network is available and skips any that have since disappeared.
// These are short films, so they intentionally bypass MIN_MOVIE_DURATION_MIN.
import { existsSync } from "node:fs";
import path from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { slugify } from "../src/lib/slug";
import { STANDARD_GENRES } from "../src/lib/sync/genres";

const envFile = path.resolve(process.cwd(), ".env");
if (!process.env.DATABASE_URL && existsSync(envFile)) process.loadEnvFile(envFile);

const db = new PrismaClient();

/** Same format as src/lib/auth/password.ts: scrypt$<saltHex>$<hashHex>, 16-byte salt, 64-byte key. */
function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

const ADMIN = { email: "admin@cinetube.local", password: "admin123", name: "Admin" };

const CHANNELS = {
  blender: { id: "UCSMOQeBJ2RAnuFungnQOxLg", title: "Blender" },
  studio: { id: "UCz75RVbH8q2jdBJ4SnwuZZQ", title: "Blender Studio" },
} as const;

type SeedMovie = {
  youtubeId: string;
  title: string;
  channel: keyof typeof CHANNELS;
  publishedAt: string;
  durationSec: number;
  viewCount: number;
  releaseYear: number;
  genres: string[]; // STANDARD_GENRES slugs
  description: string;
  overview: string;
};

const MOVIES: SeedMovie[] = [
  {
    youtubeId: "YE7VzlLtp-4",
    title: "Big Buck Bunny",
    channel: "blender",
    publishedAt: "2008-05-29T11:24:26Z",
    durationSec: 597,
    viewCount: 9052311,
    releaseYear: 2008,
    genres: ["hoat-hinh", "hai", "gia-dinh"],
    description: "Big Buck Bunny — Blender Foundation open movie (Peach project), licensed CC-BY 3.0. https://peach.blender.org",
    overview:
      "Chú thỏ khổng lồ hiền lành Big Buck Bunny chỉ muốn tận hưởng một ngày đẹp trời trong rừng, cho đến khi ba con gặm nhấm tinh quái liên tục bắt nạt những sinh vật nhỏ bé quanh mình. Bị dồn tới giới hạn, chú quyết định bày ra một màn trả đũa đầy hài hước.",
  },
  {
    youtubeId: "eRsGyueVLvQ",
    title: "Sintel",
    channel: "blender",
    publishedAt: "2010-09-30T13:28:21Z",
    durationSec: 888,
    viewCount: 5871921,
    releaseYear: 2010,
    genres: ["hoat-hinh", "phieu-luu", "gia-tuong", "chinh-kich"],
    description: "Sintel — Blender Foundation open movie (Durian project), licensed CC-BY 3.0. https://durian.blender.org",
    overview:
      "Cô gái lang thang Sintel cứu và nuôi nấng một chú rồng con bị thương, đặt tên là Scales. Khi Scales bị một con rồng trưởng thành bắt đi, cô bắt đầu hành trình đơn độc đầy hiểm nguy qua núi tuyết và sa mạc để tìm lại người bạn duy nhất của mình.",
  },
  {
    youtubeId: "R6MlUcmOul8",
    title: "Tears of Steel",
    channel: "blender",
    publishedAt: "2012-09-26T17:02:54Z",
    durationSec: 734,
    viewCount: 2702541,
    releaseYear: 2012,
    genres: ["khoa-hoc-vien-tuong", "hanh-dong"],
    description: "Tears of Steel — Blender Foundation open movie (Mango project), live action + VFX, licensed CC-BY 3.0. https://mango.blender.org",
    overview:
      "Ở Amsterdam tương lai, một nhóm chiến binh và nhà khoa học tìm cách quay ngược thời gian để cứu thế giới khỏi những cỗ máy hủy diệt. Chìa khóa của kế hoạch là hàn gắn một mối tình tan vỡ đã vô tình khởi đầu thảm họa.",
  },
  {
    youtubeId: "TLkA0RELQ1g",
    title: "Elephants Dream",
    channel: "blender",
    publishedAt: "2009-07-14T08:42:05Z",
    durationSec: 654,
    viewCount: 452711,
    releaseYear: 2006,
    genres: ["hoat-hinh", "khoa-hoc-vien-tuong", "gia-tuong"],
    description: "Elephants Dream — the first Blender open movie (Orange project, 2006), licensed CC-BY. https://orange.blender.org",
    overview:
      "Hai người đàn ông Emo và Proog cùng lạc trong một cỗ máy khổng lồ, kỳ quái và vô tận. Proog tin rằng thế giới ấy đầy những điều kỳ diệu mà chỉ ông nhìn thấy, còn Emo ngày càng nghi ngờ thực tại mà người bạn già áp đặt lên mình.",
  },
  {
    youtubeId: "Y-rmzh0PI3c",
    title: "Cosmos Laundromat",
    channel: "blender",
    publishedAt: "2015-08-10T17:11:43Z",
    durationSec: 731,
    viewCount: 1308293,
    releaseYear: 2015,
    genres: ["hoat-hinh", "gia-tuong", "hai", "chinh-kich"],
    description: "Cosmos Laundromat: First Cycle — Blender Institute open movie (Gooseberry project), licensed CC-BY 4.0. https://gooseberry.blender.org",
    overview:
      "Chú cừu Franck chán đời trên một hòn đảo hoang vắng thì gặp Victor, một gã bán hàng bí ẩn hứa hẹn cho anh cả một cuộc đời mới. Mỗi lần khoác lên chiếc áo len kỳ lạ, Franck lại bị cuốn vào một thế giới khác hoàn toàn xa lạ.",
  },
  {
    youtubeId: "WhWc3b3KhnY",
    title: "Spring",
    channel: "studio",
    publishedAt: "2019-04-04T14:00:00Z",
    durationSec: 464,
    viewCount: 11029181,
    releaseYear: 2019,
    genres: ["hoat-hinh", "gia-tuong", "gia-dinh"],
    description: "Spring — Blender Animation Studio open movie, licensed CC-BY 4.0. https://studio.blender.org/films/spring/",
    overview:
      "Cô bé chăn cừu và chú chó trung thành phải đối mặt với những linh hồn cổ xưa của núi rừng để tiếp nối vòng tuần hoàn của sự sống. Một câu chuyện thơ mộng, giàu hình ảnh về mất mát và hồi sinh khi mùa xuân trở lại.",
  },
  {
    youtubeId: "mN0zPOpADL4",
    title: "Agent 327: Operation Barbershop",
    channel: "studio",
    publishedAt: "2017-05-15T16:00:49Z",
    durationSec: 232,
    viewCount: 9486117,
    releaseYear: 2017,
    genres: ["hoat-hinh", "hanh-dong", "hai"],
    description: "Agent 327: Operation Barbershop — Blender Animation Studio, based on the comics by Martin Lodewijk, licensed CC-BY. https://studio.blender.org/films/agent-327/",
    overview:
      "Điệp viên Hà Lan lừng danh Agent 327 lần theo dấu vết đến một tiệm cắt tóc tưởng chừng vô hại ở Amsterdam. Anh nhanh chóng sa vào cuộc đối đầu nghẹt thở với gã thợ cạo Boris Kloris và một âm mưu bí mật bên dưới tiệm.",
  },
  {
    youtubeId: "_cMxraX_5RE",
    title: "Sprite Fright",
    channel: "studio",
    publishedAt: "2021-10-29T15:00:10Z",
    durationSec: 630,
    viewCount: 9595872,
    releaseYear: 2021,
    genres: ["hoat-hinh", "kinh-di", "hai"],
    description: "Sprite Fright — Blender Studio open movie, licensed CC-BY 4.0. https://studio.blender.org/films/sprite-fright/",
    overview:
      "Một nhóm thiếu niên ồn ào kéo nhau vào khu rừng nước Anh để tiệc tùng và vô tình chọc giận những tiểu yêu nấm trông có vẻ đáng yêu. Buổi dã ngoại nhanh chóng biến thành cơn ác mộng kinh dị pha hài đầy máu me.",
  },
  {
    youtubeId: "UXqq0ZvbOnk",
    title: "Charge",
    channel: "studio",
    publishedAt: "2022-12-15T16:37:21Z",
    durationSec: 263,
    viewCount: 2577812,
    releaseYear: 2022,
    genres: ["hoat-hinh", "hanh-dong", "khoa-hoc-vien-tuong"],
    description: "Charge — Blender Studio open movie, licensed CC-BY 4.0. https://studio.blender.org/films/charge/",
    overview:
      "Trong một thế giới hậu tận thế cạn kiệt năng lượng, một ông lão liều mình đột nhập nhà máy được canh giữ bởi người máy sát thủ để lấy chút điện năng cuối cùng. Cuộc rượt đuổi căng thẳng hé lộ lý do thật sự đằng sau phi vụ liều lĩnh ấy.",
  },
  {
    youtubeId: "PVGeM40dABA",
    title: "Coffee Run",
    channel: "studio",
    publishedAt: "2020-05-29T13:00:12Z",
    durationSec: 185,
    viewCount: 1019119,
    releaseYear: 2020,
    genres: ["hoat-hinh", "chinh-kich"],
    description: "Coffee Run — Blender Studio open movie, licensed CC-BY 4.0. https://studio.blender.org/films/coffee-run/",
    overview:
      "Được tiếp sức bởi caffeine, một cô gái trẻ lao vun vút qua những ký ức về một mối tình đã qua. Bộ phim ngắn đầy màu sắc kể về việc buông bỏ quá khứ để bước tiếp.",
  },
  {
    youtubeId: "SkVqJ1SGeL0",
    title: "Caminandes 3: Llamigos",
    channel: "blender",
    publishedAt: "2016-01-30T00:05:27Z",
    durationSec: 150,
    viewCount: 1085588,
    releaseYear: 2016,
    genres: ["hoat-hinh", "hai", "gia-dinh"],
    description: "Caminandes 3: Llamigos — Blender Institute short, licensed CC-BY. http://www.caminandes.com",
    overview:
      "Chú lạc đà không bướu Koro ở Patagonia đang tìm cách kiếm ăn trong mùa đông giá rét thì gặp phải một chú chim cánh cụt tinh nghịch tên Oti. Cuộc giành giật quả mọng giữa hai kẻ ngốc nghếch dần biến thành một tình bạn bất ngờ.",
  },
  {
    youtubeId: "lqiN98z6Dak",
    title: "Glass Half",
    channel: "blender",
    publishedAt: "2015-10-30T18:13:25Z",
    durationSec: 193,
    viewCount: 259728,
    releaseYear: 2015,
    genres: ["hoat-hinh", "hai"],
    description: "Glass Half — Blender Institute cartoon, licensed CC-BY. https://cloud.blender.org/p/glass-half",
    overview:
      "Hai nhà phê bình nghệ thuật trong một phòng tranh không thể thống nhất về những tác phẩm trước mắt. Cuộc tranh cãi về cái đẹp ngày càng leo thang theo cách hài hước và khó đoán.",
  },
  {
    youtubeId: "u9lj-c29dxI",
    title: "Wing It!",
    channel: "studio",
    publishedAt: "2023-09-12T15:11:22Z",
    durationSec: 238,
    viewCount: 1196454,
    releaseYear: 2023,
    genres: ["hoat-hinh", "hai", "phieu-luu"],
    description: "WING IT! — Blender Studio open movie, licensed CC-BY 4.0. https://studio.blender.org/films/wing-it/",
    overview:
      "Một chú gà và một chú mèo tự tay chế tạo tên lửa trong nhà kho nông trại để bay vào vũ trụ. Kế hoạch táo bạo nhưng vụng về của đôi bạn dẫn tới hàng loạt tình huống dở khóc dở cười.",
  },
];

/** null = could not reach YouTube (keep the movie); false = gone or not embeddable (skip it). */
async function oembedOk(youtubeId: string): Promise<boolean | null> {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (res.ok) return true;
    if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 404) return false;
    return null;
  } catch {
    return null;
  }
}

/**
 * Sharpest 16:9 thumbnail that exists. hqdefault/sddefault are 4:3 with black bars, so prefer
 * maxresdefault (1280×720), then hq720, and only then fall back to hqdefault.
 */
async function bestThumbnailUrl(youtubeId: string): Promise<string> {
  for (const name of ["maxresdefault", "hq720"]) {
    const url = `https://i.ytimg.com/vi/${youtubeId}/${name}.jpg`;
    try {
      const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
      if (res.ok) return url;
    } catch {
      break; // offline: don't wait on the next probe
    }
  }
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

async function main() {
  // 1. Genres
  for (const g of STANDARD_GENRES) {
    await db.genre.upsert({ where: { slug: g.slug }, update: { name: g.name }, create: { slug: g.slug, name: g.name } });
  }

  // 2. Demo sources (official Blender channels)
  const sourceIds: Record<keyof typeof CHANNELS, string> = { blender: "", studio: "" };
  for (const [key, ch] of Object.entries(CHANNELS) as [keyof typeof CHANNELS, (typeof CHANNELS)[keyof typeof CHANNELS]][]) {
    const src = await db.source.upsert({
      where: { youtubeId: ch.id },
      update: {},
      create: {
        type: "CHANNEL",
        youtubeId: ch.id,
        title: ch.title,
        uploadsPlaylistId: `UU${ch.id.slice(2)}`,
      },
    });
    sourceIds[key] = src.id;
  }

  // 3. Movies
  const verified: string[] = [];
  const dropped: string[] = [];
  const unverified: string[] = [];
  for (const m of MOVIES) {
    const ok = await oembedOk(m.youtubeId);
    if (ok === false) {
      dropped.push(m.youtubeId);
      continue;
    }
    (ok ? verified : unverified).push(m.youtubeId);

    const ch = CHANNELS[m.channel];
    const thumbnailUrl = await bestThumbnailUrl(m.youtubeId);
    const common = {
      title: m.title,
      description: m.description,
      thumbnailUrl,
      // Demo has no TMDB key: use the wide YouTube frame as backdrop for the hero/watch page.
      backdropUrl: thumbnailUrl.includes("hqdefault") ? null : thumbnailUrl,
      durationSec: m.durationSec,
      publishedAt: new Date(m.publishedAt),
      channelId: ch.id,
      channelTitle: ch.title,
      embeddable: true,
      overview: m.overview,
      releaseYear: m.releaseYear,
      country: "Hà Lan",
    };
    const existing = await db.movie.findUnique({ where: { youtubeId: m.youtubeId }, select: { id: true } });
    if (existing) {
      // Keep slug, status (admin may have hidden it), view count and enrichment that a real sync may have updated.
      await db.movie.update({
        where: { id: existing.id },
        data: { ...common, genres: { set: m.genres.map((slug) => ({ slug })) } },
      });
    } else {
      await db.movie.create({
        data: {
          ...common,
          genres: { connect: m.genres.map((slug) => ({ slug })) },
          youtubeId: m.youtubeId,
          slug: await freeSlug(slugify(m.title) || m.youtubeId.toLowerCase()),
          viewCount: m.viewCount,
          status: "ACTIVE",
          blockedRegions: "[]",
          source: { connect: { id: sourceIds[m.channel] } },
        },
      });
    }
  }

  // 4. Demo admin (password only set on creation, so a changed password survives re-seeding)
  await db.user.upsert({
    where: { email: ADMIN.email },
    update: { role: "ADMIN" },
    create: { email: ADMIN.email, name: ADMIN.name, role: "ADMIN", passwordHash: hashPassword(ADMIN.password) },
  });

  const [genres, sources, movies, users] = await Promise.all([
    db.genre.count(),
    db.source.count(),
    db.movie.count(),
    db.user.count(),
  ]);
  console.log(`Seed xong: ${genres} thể loại, ${sources} nguồn, ${movies} phim, ${users} người dùng.`);
  console.log(`  oEmbed OK: ${verified.length}${verified.length ? ` (${verified.join(", ")})` : ""}`);
  if (unverified.length) console.log(`  Không kiểm tra được (offline?), vẫn giữ: ${unverified.join(", ")}`);
  if (dropped.length) console.log(`  Bỏ qua (video không còn/không nhúng được): ${dropped.join(", ")}`);
  console.log(`  Admin demo: ${ADMIN.email} / ${ADMIN.password}`);
}

async function freeSlug(base: string): Promise<string> {
  let slug = base;
  for (let i = 2; await db.movie.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;
  return slug;
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
