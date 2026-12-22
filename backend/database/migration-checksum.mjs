import { createHash } from "node:crypto";

// Checksums of the mixed LF/CRLF working copies in d99ca4b. Each copy
// normalized to the corresponding committed SQL. Keyed by normalized SQL
// hash so subsequent SQL edits cannot match these legacy checksums.
const legacyChecksums = new Map([
  ["c02eb061634d908956c6ad1a686c28569f2cb1335a876cc08f48bfb7a804212f", "fb51f25f12e4b89a6fdaa10c31217b0344746490865ec8215813f0fd98b44b58"],
  ["9bafcd07d25bfe6bfd387e4552930c27be015f4a0a2ceeb74b60f0f1ba04bde9", "e0b5c07e31fc7bb3016449abd471ecdac438c5075b48811609d62dc7c05e59a7"],
  ["2908d730087d9cb14e7110943733084e6ef0d1bb66563f1522acde8d6ac2fe9f", "315f21745e64d65e6d398edaa1a2d2ab1908082925f4138bd2cf6fd26c4d387a"],
  ["dc36e8256b59da95fd3d172c848313de2383b97ecb53c048d9258c3a948a4dbd", "f8ba62923cfffd05a172d6abf12ec9e1ed6a626b3dcae91afcb65dff95b4da69"],
]);

export function migrationChecksum(sql) {
  return createHash("sha256").update(sql.replace(/\r\n/g, "\n")).digest("hex");
}

export function matchesMigrationChecksum(sql, checksum) {
  const lf = sql.replace(/\r\n/g, "\n");
  const hash = (text) => createHash("sha256").update(text).digest("hex");
  const canonical = hash(lf);
  return [canonical, hash(lf.replace(/\n/g, "\r\n")), hash(sql), legacyChecksums.get(canonical)].includes(checksum);
}
