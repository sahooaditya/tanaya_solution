const { existsSync } = require("node:fs");
const { join } = require("node:path");
const file = join(__dirname, ".env");
if (existsSync(file)) {
  if (typeof process.loadEnvFile !== "function") {
    throw new Error("Loading .env requires Node.js 20.12 or newer.");
  }
  process.loadEnvFile(file);
}
