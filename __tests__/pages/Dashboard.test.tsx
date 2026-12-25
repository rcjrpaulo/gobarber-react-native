import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import App from "../../src/App";

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setMany({
    "@GoBarber:token": "token-salvo",
    "@GoBarber:user": JSON.stringify({ id: "1", name: "Fulano" }),
  });
});

test("o botão 'sair' encerra a sessão e volta para o login", async () => {
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole("button", { name: /^sair$/i }));

  expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();
  expect(screen.queryByText("DASHBOARD")).not.toBeOnTheScreen();
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
});
