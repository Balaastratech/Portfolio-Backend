-- Visitor count of the public site (his yes 24-12-2026): a number per day, page and country. No cookie, no IP, nothing about a person. Additive; safe to run twice.
-- Rollback: migrations/rollback/0006_site_visits.down.sql
CREATE TABLE IF NOT EXISTS "site_visits" (
	"day" date NOT NULL,
	"path" varchar(120) NOT NULL,
	"country" varchar(2) DEFAULT '' NOT NULL,
	"entries" integer DEFAULT 0 NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	PRIMARY KEY ("day", "path", "country")
);
