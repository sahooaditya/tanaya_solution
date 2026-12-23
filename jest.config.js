const nextJest = require("next/jest");

const createJestConfig = nextJest({ dir: "./" });

module.exports = createJestConfig({
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testPathIgnorePatterns: ["<rootDir>/node_modules/", "<rootDir>/.next/", "<rootDir>/.next-e2e/", "<rootDir>/backend/", "<rootDir>/e2e/"],
  modulePathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/.next-e2e/"],
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/**/*.test.{ts,tsx}"],
  coverageThreshold: { global: { statements: 42, branches: 30, functions: 45, lines: 44 } },
});
