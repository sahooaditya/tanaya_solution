import { createHash } from "node:crypto";

export function migrationChecksum(sql) {
  return createHash("sha256").update(sql.replace(/\r\n/g, "\n")).digest("hex");
}

export function matchesMigrationChecksum(sql, checksum) {
  const lf = sql.replace(/\r\n/g, "\n");
  const hash = (text) => createHash("sha256").update(text).digest("hex");
  return [hash(lf), hash(lf.replace(/\n/g, "\r\n")), hash(sql)].includes(checksum);
}
