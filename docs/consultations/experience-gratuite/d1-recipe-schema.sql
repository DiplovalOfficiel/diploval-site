-- Recette uniquement. Ne pas appliquer à une base de production.
CREATE TABLE IF NOT EXISTS recipe_envelopes (
  path TEXT PRIMARY KEY NOT NULL,
  dossier TEXT NOT NULL,
  version TEXT NOT NULL,
  receipt TEXT NOT NULL,
  etag TEXT NOT NULL,
  envelope TEXT NOT NULL CHECK(json_valid(envelope)),
  UNIQUE(dossier,version,receipt)
);
CREATE TABLE IF NOT EXISTS recipe_outbox (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT NOT NULL,
  etag TEXT NOT NULL,
  envelope TEXT NOT NULL CHECK(json_valid(envelope)),
  UNIQUE(path,etag)
);
CREATE TRIGGER IF NOT EXISTS recipe_enqueue_insert AFTER INSERT ON recipe_envelopes
BEGIN
  INSERT INTO recipe_outbox(path,etag,envelope) VALUES(NEW.path,NEW.etag,NEW.envelope);
END;
CREATE TRIGGER IF NOT EXISTS recipe_enqueue_update AFTER UPDATE ON recipe_envelopes
BEGIN
  INSERT INTO recipe_outbox(path,etag,envelope) VALUES(NEW.path,NEW.etag,NEW.envelope);
END;
