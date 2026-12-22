import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
