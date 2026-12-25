module.exports = {
  preset: "@react-native/jest-preset",
  setupFiles: ["react-native-gesture-handler/jestSetup", "./jest.setup.js"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native[^/]*|@react-native[^/]*|@react-navigation)/)",
  ],
};
