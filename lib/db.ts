import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __qd_sql: ReturnType<typeof postgres> | undefined;
}

function make() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  return postgres(url, {
    ssl: isLocal ? false : "require",
    max: isLocal ? 10 : 3,
    prepare: false,
    idle_timeout: 20,
    onnotice: () => {},
    types: {
      // numeric -> JS number (summalar 16 xonagacha — xavfsiz)
      numeric: { to: 1700, from: [1700], serialize: (x: number) => String(x), parse: (x: string) => Number(x) },
      // date -> "YYYY-MM-DD" (satr)
      date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x },
      // bigint -> number
      bigint: { to: 20, from: [20], serialize: (x: number) => String(x), parse: (x: string) => Number(x) },
    },
  });
}

export const sql: ReturnType<typeof postgres> = globalThis.__qd_sql ?? (globalThis.__qd_sql = make());
