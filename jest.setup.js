jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest")
);

jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default
);

// O jestSetup da gesture-handler só troca os botões legados; o RectButton
// atual depende do detector nativo, então nos testes ele vira um Pressable.
jest.mock("react-native-gesture-handler", () => {
  const { Pressable } = require("react-native");
  const actual = jest.requireActual("react-native-gesture-handler");

  return Object.create(actual, {
    RectButton: { value: Pressable, enumerable: true },
  });
});
