import type { Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../config/database.js';

// Visitor count of the public site: a number per day (IST), page and country. No cookie, no IP, nothing about a person is stored.
// `entries` = visits that began on that page, `views` = pages opened.
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|python|node/i;
const DAY = sql`(now() at time zone 'Asia/Kolkata')::date`;

// The table is made by the first request, so a deploy needs no hand on the live database; migrations/0006 holds the same statement.
let table: Promise<unknown> | null = null;
function ready() {
    table ??= db.execute(sql`CREATE TABLE IF NOT EXISTS "site_visits" ("day" date NOT NULL, "path" varchar(120) NOT NULL, "country" varchar(2) DEFAULT '' NOT NULL,
        "entries" integer DEFAULT 0 NOT NULL, "views" integer DEFAULT 0 NOT NULL, PRIMARY KEY ("day", "path", "country"))`)
        .catch((e) => { table = null; throw e; });
    return table;
}

export async function countVisit(req: Request, res: Response) {
    const { path, entry } = req.body as { path: string; entry?: boolean };
    if (BOT.test(String(req.headers['user-agent'] ?? 'bot'))) return res.status(204).end();
    const c = String(req.headers['x-vercel-ip-country'] ?? '').toUpperCase();
    const country = /^[A-Z]{2}$/.test(c) ? c : '';
    try {
        await ready();
        await db.execute(sql`INSERT INTO "site_visits" ("day", "path", "country", "entries", "views") VALUES (${DAY}, ${path}, ${country}, ${entry ? 1 : 0}, 1)
            ON CONFLICT ("day", "path", "country") DO UPDATE SET "views" = "site_visits"."views" + 1, "entries" = "site_visits"."entries" + ${entry ? 1 : 0}`);
    } catch (error) {
        console.error('visit not counted:', error); // the visitor never notices
    }
    return res.status(204).end();
}

/** Totals of one day (YYYY-MM-DD, IST): {day, visits, views}. visits is null when nothing was ever counted on or before that day. */
export async function getVisits(req: Request, res: Response) {
    const day = String(req.params.day);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return res.status(404).json({ error: 'Not Found' });
    try {
        await ready();
        const r = await db.execute(sql`SELECT sum("entries") FILTER (WHERE "day" = ${day}::date)::int AS visits, sum("views") FILTER (WHERE "day" = ${day}::date)::int AS views,
            min("day") AS since FROM "site_visits" WHERE "day" <= ${day}::date`);
        const row = (r.rows?.[0] ?? {}) as { visits: number | null; views: number | null; since: string | null };
        return res.set('Cache-Control', 'no-store').json({ day, visits: row.since ? row.visits ?? 0 : null, views: row.since ? row.views ?? 0 : null });
    } catch (error) {
        console.error('visits not readable:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}
