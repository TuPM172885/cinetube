export const SOURCE_TYPE = { CHANNEL: "CHANNEL", PLAYLIST: "PLAYLIST" } as const;
export type SourceType = (typeof SOURCE_TYPE)[keyof typeof SOURCE_TYPE];

export const MOVIE_STATUS = { ACTIVE: "ACTIVE", HIDDEN: "HIDDEN", REMOVED: "REMOVED" } as const;
export type MovieStatus = (typeof MOVIE_STATUS)[keyof typeof MOVIE_STATUS];

export const ROLE = { USER: "USER", ADMIN: "ADMIN" } as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

export const SYNC_KIND = { SOURCE: "SOURCE", HEALTH_CHECK: "HEALTH_CHECK", ENRICH: "ENRICH" } as const;
export type SyncKind = (typeof SYNC_KIND)[keyof typeof SYNC_KIND];

export const SESSION_COOKIE = "ct_session";
export const SESSION_TTL_DAYS = 30;

export const PAGE_SIZE = 24;
