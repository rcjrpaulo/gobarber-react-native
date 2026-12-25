import React from "react";
import { act, render, screen } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import App from "../../src/App";

type Stored = Record<string, string | null>;

function loadingIndicators(): number {
  return screen.container.queryAll(
    (element) => element.type === "ActivityIndicator"
  ).length;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("enquanto lê a sessão do aparelho, mostra só o indicador de carregamento", async () => {
  let finishReading: (stored: Stored) => void = () => undefined;
  jest.spyOn(AsyncStorage, "getMany").mockReturnValueOnce(
    new Promise<Stored>((resolve) => {
      finishReading = resolve;
    })
  );

  await render(<App />);

  expect(loadingIndicators()).toBe(1);
  expect(screen.queryByText("Faça seu Logon")).not.toBeOnTheScreen();
  expect(screen.queryByText("DASHBOARD")).not.toBeOnTheScreen();

  await act(async () => {
    finishReading({ "@GoBarber:token": null, "@GoBarber:user": null });
  });

  expect(loadingIndicators()).toBe(0);
  expect(screen.getByText("Faça seu Logon")).toBeOnTheScreen();
});

test("sem sessão salva, o app abre na tela de login e o dashboard fica fora de alcance", async () => {
  await render(<App />);

  expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();
  expect(screen.queryByText("DASHBOARD")).not.toBeOnTheScreen();
});

test("com sessão salva, o app abre direto no dashboard, sem passar pelo login", async () => {
  await AsyncStorage.setMany({
    "@GoBarber:token": "token-salvo",
    "@GoBarber:user": JSON.stringify({ id: "1", name: "Fulano" }),
  });

  await render(<App />);

  expect(await screen.findByText("DASHBOARD")).toBeOnTheScreen();
  expect(screen.queryByText("Faça seu Logon")).not.toBeOnTheScreen();
  expect(screen.queryByText("Crie sua conta")).not.toBeOnTheScreen();
});
