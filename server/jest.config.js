export default {
  testEnvironment: "node",
  testMatch: ["**/src/tests/**/*.test.js"],
  collectCoverageFrom: [
    "src/utils/**/*.js",
    "src/constants/**/*.js",
    "src/services/**/*.js",
    "src/middleware/**/*.js",
    "!src/seeds/**",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "text-summary"],
};
