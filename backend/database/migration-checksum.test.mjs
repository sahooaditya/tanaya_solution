import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { migrationChecksum, matchesMigrationChecksum } from "./migration-checksum.mjs";

test("accepts equivalent LF and CRLF migrations", () => {
  const lf = "SELECT 1;\nSELECT 2;\n";
  const crlf = lf.replace(/\n/g, "\r\n");
  const legacy = createHash("sha256").update(crlf).digest("hex");
  assert.equal(migrationChecksum(lf), migrationChecksum(crlf));
  assert.equal(matchesMigrationChecksum(lf, legacy), true);
  assert.equal(matchesMigrationChecksum(crlf, migrationChecksum(lf)), true);
  assert.equal(matchesMigrationChecksum("SELECT 3;\n", legacy), false);
});

test("accepts the observed mixed-line-ending checksum only for unchanged SQL", async () => {
  const sql = await readFile(new URL("./migrations/002_api_resource_records.sql", import.meta.url), "utf8");
  const legacy = "fb51f25f12e4b89a6fdaa10c31217b0344746490865ec8215813f0fd98b44b58";
  assert.equal(matchesMigrationChecksum(sql, legacy), true);
  assert.equal(matchesMigrationChecksum(sql + "\nSELECT 1;", legacy), false);
});
