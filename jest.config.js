// A suíte roda duas vezes, uma como iOS e outra como Android, porque o
// layout das telas de login e cadastro muda conforme a plataforma.
const project = (platform) => ({
  displayName: platform,
  preset: "@react-native/jest-preset",
  haste: {
    defaultPlatform: platform,
    platforms: ["android", "ios", "native"],
  },
  setupFiles: ["react-native-gesture-handler/jestSetup", "./jest.setup.js"],
  testMatch: ["<rootDir>/__tests__/**/*.test.{ts,tsx}"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native[^/]*|@react-native[^/]*|@react-navigation)/)",
  ],
});

module.exports = {
  projects: [project("ios"), project("android")],
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/**/*.d.ts"],
  coverageThreshold: {
    global: {
      statements: 99,
      branches: 99,
      functions: 99,
      lines: 99,
    },
  },
};
