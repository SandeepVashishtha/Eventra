/** @type {import('jest').Config} */
const config = {
  testEnvironment: "node",
  testMatch: ["**/__tests__/**/*.test.{js,jsx,ts,tsx}"],
  // Compile ESM source so tests can import the real modules.
  transform: { "^.+[.](js|jsx)$": "next/dist/build/swc/jest-transformer" },
};

export default config;
