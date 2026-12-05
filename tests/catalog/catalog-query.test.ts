import { beforeEach, describe, expect, it, vi } from "vitest";

// Keep tests DB-free: replace the Prisma client with spies.
const { findMany, count, findFirst, genreFindUnique, seriesFindFirst } = vi.hoisted(() => ({
  seriesFindFirst: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  findFirst: vi.fn(),
  genreFindUnique: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  db: { movie: { findMany, count, findFirst }, genre: { findUnique: genreFindUnique }, series: { findFirst: seriesFindFirst } },
}));

const {
  buildCatalogHref,
  buildListMoviesQuery,
  buildMovieOrderBy,
  buildMovieWhere,
  caseVariants,
  catalogDetailExists,
  listMovies,
  normalizeListParams,
  normalizeQuery,
  parseCatalogDetailPath,
  searchTerms,
  watchableOnly,
} = await import("@/lib/catalog");
const { PAGE_SIZE } = await import("@/lib/constants");

describe("normalizeListParams", () => {
  it("applies defaults", () => {
    expect(normalizeListParams({})).toEqual({ q: "", genre: "", year: null, sort: "new", page: 1 });
  });
  it("parses raw searchParams (arrays take the first value)", () => {
    expect(
      normalizeListParams({ q: ["  Hành   động  ", "x"], genre: "Hanh-Dong", year: "2008", sort: "popular", page: "3" }),
    ).toEqual({ q: "Hành động", genre: "hanh-dong", year: 2008, sort: "popular", page: 3 });
  });
  it("rejects junk", () => {
    expect(normalizeListParams({ year: "abc", sort: "DROP TABLE", page: "-2", genre: "<script>" })).toEqual({
      q: "",
      genre: "script",
      year: null,
      sort: "new",
      page: 1,
    });
    expect(normalizeListParams({ year: "99999", page: "1.5abc" }).year).toBeNull();
  });
  it("caps the query length and NFC-normalizes", () => {
    const nfd = "Hành"; // "Hành" decomposed
    expect(normalizeListParams({ q: nfd }).q).toBe("Hành");
    expect(normalizeListParams({ q: "a".repeat(500) }).q).toHaveLength(100);
  });
  it("accepts typed params", () => {
    expect(normalizeListParams({ year: 2020, page: 2, sort: "rating" })).toMatchObject({ year: 2020, page: 2, sort: "rating" });
  });
});

describe("search terms & case variants", () => {
  it("splits and dedupes terms", () => {
    expect(searchTerms("  phim  hay phim ")).toEqual(["phim", "hay"]);
    expect(searchTerms("")).toEqual([]);
  });
  it("covers lower, Capitalized and UPPER forms for non-ASCII case folding", () => {
    expect(caseVariants("đỘNG")).toEqual(["đỘNG", "động", "Động", "ĐỘNG"]);
    expect(caseVariants("spring")).toEqual(["spring", "Spring", "SPRING"]);
  });
});

describe("buildMovieWhere", () => {
  it("always restricts to ACTIVE", () => {
    expect(buildMovieWhere({ q: "", genre: "", year: null })).toEqual({ status: "ACTIVE", videoKind: "MOVIE" });
  });
  it("ANDs one OR-group per term over title/overview/channelTitle", () => {
    const where = buildMovieWhere({ q: "sintel", genre: "", year: null });
    expect(where.status).toBe("ACTIVE");
    const and = where.AND as Array<{ OR: unknown[] }>;
    expect(and).toHaveLength(1);
    expect(and[0].OR).toContainEqual({ title: { contains: "sintel" } });
    expect(and[0].OR).toContainEqual({ overview: { contains: "Sintel" } });
    expect(and[0].OR).toContainEqual({ channelTitle: { contains: "SINTEL" } });
    expect(and[0].OR).toHaveLength(3 * 3);
  });
  it("adds genre and year filters", () => {
    const where = buildMovieWhere({ q: "a b", genre: "hoat-hinh", year: 2010 });
    expect(where.AND).toHaveLength(4);
    expect(where.AND).toContainEqual({ genres: { some: { slug: "hoat-hinh" } } });
    expect(where.AND).toContainEqual({ releaseYear: 2010 });
  });
});

describe("buildMovieOrderBy", () => {
  it("maps sort keys with a stable tiebreaker", () => {
    expect(buildMovieOrderBy("new")).toEqual([{ publishedAt: "desc" }, { id: "asc" }]);
    expect(buildMovieOrderBy("popular")[0]).toEqual({ viewCount: "desc" });
    expect(buildMovieOrderBy("rating")[0]).toEqual({ rating: { sort: "desc", nulls: "last" } });
    expect(buildMovieOrderBy("title")[0]).toEqual({ title: "asc" });
    for (const key of ["new", "popular", "rating", "year", "title"] as const) {
      expect(buildMovieOrderBy(key).at(-1)).toEqual({ id: "asc" });
    }
  });
});

describe("buildListMoviesQuery", () => {
  it("paginates with PAGE_SIZE", () => {
    const q = buildListMoviesQuery(normalizeListParams({ page: "3" }));
    expect(q.skip).toBe(2 * PAGE_SIZE);
    expect(q.take).toBe(PAGE_SIZE);
    expect(q.select).toMatchObject({ id: true, slug: true, title: true });
  });
});

describe("buildCatalogHref", () => {
  it("drops defaults and empties", () => {
    expect(buildCatalogHref("/movies", normalizeListParams({}))).toBe("/movies");
    expect(buildCatalogHref("/movies", normalizeListParams({ q: "hà nội", sort: "popular" }), { page: 2 })).toBe(
      "/movies?q=h%C3%A0+n%E1%BB%99i&sort=popular&page=2",
    );
  });
});

describe("listMovies", () => {
  beforeEach(() => {
    findMany.mockReset().mockResolvedValue([]);
    count.mockReset().mockResolvedValue(50);
  });
  it("queries with the built where/orderBy and reports page counts", async () => {
    const res = await listMovies({ q: "big", genre: "hoat-hinh", sort: "popular", page: "2" });
    expect(findMany).toHaveBeenCalledTimes(1);
    const args = findMany.mock.calls[0][0];
    expect(args.where.status).toBe("ACTIVE");
    expect(args.orderBy[0]).toEqual({ viewCount: "desc" });
    expect(args.skip).toBe(PAGE_SIZE);
    expect(count).toHaveBeenCalledWith({ where: args.where });
    expect(res).toMatchObject({ total: 50, page: 2, pageCount: Math.ceil(50 / PAGE_SIZE) });
  });
  it("never lists non-ACTIVE movies, even with no filters", async () => {
    await listMovies();
    expect(findMany.mock.calls[0][0].where).toEqual({ status: "ACTIVE", videoKind: "MOVIE" });
  });
});

describe("search wildcard escaping", () => {
  it("strips LIKE metacharacters (% _ backslash) from the query", () => {
    expect(normalizeQuery("50%")).toBe("50");
    expect(normalizeQuery(String.raw`big_buck\bunny`)).toBe("big buck bunny");
    expect(normalizeListParams({ q: "%sintel%" }).q).toBe("sintel");
  });
  it("treats a query that is only wildcards as no query", () => {
    for (const q of ["%", "%%", "_", "___", "\\", String.raw` % _ \ `]) {
      expect(normalizeListParams({ q }).q).toBe("");
      expect(searchTerms(q)).toEqual([]);
      expect(buildMovieWhere({ q, genre: "", year: null })).toEqual({ status: "ACTIVE", videoKind: "MOVIE" });
    }
  });
  it("never passes % or _ into a contains filter", () => {
    const where = buildMovieWhere({ q: "a%b _c", genre: "", year: null });
    const json = JSON.stringify(where);
    expect(json).not.toMatch(/[%_]/);
    expect(where.AND).toHaveLength(3); // "a", "b", "c"
  });
});

describe("parseCatalogDetailPath", () => {
  it("recognises movie and genre detail paths", () => {
    expect(parseCatalogDetailPath("/movies/sintel")).toEqual({ kind: "movie", slug: "sintel" });
    expect(parseCatalogDetailPath("/genres/hoat-hinh/")).toEqual({ kind: "genre", slug: "hoat-hinh" });
    expect(parseCatalogDetailPath("/movies/h%C3%A0-n%E1%BB%99i")).toEqual({ kind: "movie", slug: "hà-nội" });
  });
  it("ignores listings and other paths", () => {
    for (const p of ["/", "/movies", "/movies/", "/genres", "/movies/a/b", "/me/watchlist", "/admin/movies/x"]) {
      expect(parseCatalogDetailPath(p)).toBeNull();
    }
  });
  it("maps a malformed escape to an empty slug", () => {
    expect(parseCatalogDetailPath("/movies/%E0%A4%A")).toEqual({ kind: "movie", slug: "" });
  });
});

describe("catalogDetailExists", () => {
  beforeEach(() => {
    findFirst.mockReset();
    genreFindUnique.mockReset();
  });
  it("passes through non-detail paths without querying", async () => {
    expect(await catalogDetailExists("/movies")).toBe(true);
    expect(findFirst).not.toHaveBeenCalled();
    expect(genreFindUnique).not.toHaveBeenCalled();
  });
  it("looks movies up by slug, ACTIVE only, selecting just the id", async () => {
    findFirst.mockResolvedValueOnce({ id: "m1" }).mockResolvedValueOnce(null);
    expect(await catalogDetailExists("/movies/sintel")).toBe(true);
    expect(findFirst).toHaveBeenCalledWith({ where: { slug: "sintel", ...watchableOnly }, select: { id: true } });
    expect(await catalogDetailExists("/movies/hidden")).toBe(false);
  });
  it("looks series up by slug, hidden ones excluded", async () => {
    seriesFindFirst.mockResolvedValueOnce({ id: "s1" }).mockResolvedValueOnce(null);
    expect(await catalogDetailExists("/series/thien-dao-sup-do")).toBe(true);
    expect(seriesFindFirst).toHaveBeenCalledWith({ where: { slug: "thien-dao-sup-do", hiddenByAdmin: false }, select: { id: true } });
    expect(await catalogDetailExists("/series/nope")).toBe(false);
    expect(parseCatalogDetailPath("/series/abc")).toEqual({ kind: "series", slug: "abc" });
  });
  it("only lets confirmed episodes of visible series through /movies/<slug>", () => {
    expect(watchableOnly).toEqual({
      status: "ACTIVE",
      OR: [{ videoKind: "MOVIE" }, { seriesMatch: "CONFIRMED", series: { hiddenByAdmin: false } }],
    });
  });
  it("looks genres up by unique slug", async () => {
    genreFindUnique.mockResolvedValueOnce(null);
    expect(await catalogDetailExists("/genres/nope")).toBe(false);
    expect(genreFindUnique).toHaveBeenCalledWith({ where: { slug: "nope" }, select: { id: true } });
  });
  it("rejects empty/oversized slugs without querying", async () => {
    expect(await catalogDetailExists("/movies/%ZZ")).toBe(false);
    expect(await catalogDetailExists(`/movies/${"a".repeat(201)}`)).toBe(false);
    expect(findFirst).not.toHaveBeenCalled();
  });
});
