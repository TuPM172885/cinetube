import { describe, expect, it } from "vitest";
import { freshEpisodes, isAllowedPushEndpoint, seriesPushPayload, vapidSubject, type PushEpisode } from "@/lib/push/plan";

describe("vapidSubject", () => {
  const base = { VAPID_SUBJECT: "", CONTACT_EMAIL: "", SITE_URL: "http://localhost:3000" };
  it("prefers the explicit subject, then the contact email, then an https site URL", () => {
    expect(vapidSubject({ ...base, VAPID_SUBJECT: "mailto:a@b.vn", CONTACT_EMAIL: "c@d.vn" })).toBe("mailto:a@b.vn");
    expect(vapidSubject({ ...base, CONTACT_EMAIL: "c@d.vn" })).toBe("mailto:c@d.vn");
    expect(vapidSubject({ ...base, SITE_URL: "https://cinetube.vn" })).toBe("https://cinetube.vn");
  });
  it("never returns an http URL (push services reject it)", () => {
    expect(vapidSubject(base)).toMatch(/^mailto:/);
  });
});

describe("isAllowedPushEndpoint", () => {
  it("accepts the browsers' push services", () => {
    for (const url of [
      "https://fcm.googleapis.com/fcm/send/abc:def",
      "https://updates.push.services.mozilla.com/wpush/v2/gAAA",
      "https://web.push.apple.com/QGx",
      "https://wns2-par02p.notify.windows.com/w/?token=x",
    ]) {
      expect(isAllowedPushEndpoint(url), url).toBe(true);
    }
  });

  it("rejects anything else (the server would POST to it)", () => {
    for (const url of [
      "http://fcm.googleapis.com/fcm/send/x",
      "https://fcm.googleapis.com:8443/x",
      "https://evil.example/fcm.googleapis.com",
      "https://fcm.googleapis.com.evil.example/x",
      "https://localhost/x",
      "https://169.254.169.254/latest",
      "not a url",
    ]) {
      expect(isAllowedPushEndpoint(url), url).toBe(false);
    }
  });
});

const now = new Date("2026-12-05T12:00:00Z");
const ep = (id: string, episodeFrom: number, hoursAgo: number, extra: Partial<PushEpisode> = {}): PushEpisode => ({
  id,
  slug: `slug-${id}`,
  seriesId: "s1",
  videoKind: "EPISODE",
  seasonFrom: 2,
  seasonTo: 2,
  episodeFrom,
  episodeTo: episodeFrom,
  publishedAt: new Date(now.getTime() - hoursAgo * 3600e3),
  seriesConfirmedAt: now,
  ...extra,
});

describe("new-episode notifications", () => {
  it("announces only recent episodes, once per episode, in viewing order", () => {
    const fresh = freshEpisodes([ep("b", 8, 2), ep("old", 1, 24 * 30), ep("a", 7, 5), ep("a-copy", 7, 1)], now);
    expect(fresh.map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("uses the confirmation time when the publish date is unknown", () => {
    expect(freshEpisodes([ep("x", 1, 0, { publishedAt: null })], now)).toHaveLength(1);
  });

  it("builds one notification per series linking the earliest new episode", () => {
    const series = { id: "s1", title: "Thiên Đạo Sụp Đổ" };
    expect(seriesPushPayload(series, [ep("a", 7, 1)])).toEqual({
      title: "Thiên Đạo Sụp Đổ có tập mới",
      body: "Mùa 2 · Tập 7 vừa lên CineTube.",
      url: "/movies/slug-a",
      tag: "series-s1",
    });
    const many = seriesPushPayload(series, [ep("a", 7, 1), ep("b", 8, 1), ep("c", 9, 1), ep("d", 10, 1)])!;
    expect(many.body).toBe("4 tập mới: Mùa 2 · Tập 7, Mùa 2 · Tập 8, Mùa 2 · Tập 9…");
    expect(many.url).toBe("/movies/slug-a");
    expect(seriesPushPayload(series, [])).toBeNull();
  });
});
