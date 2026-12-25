import React from "react";
import { Alert } from "react-native";
import { render, screen, userEvent } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import App from "../src/App";
import { fakeApi } from "./helpers/api";
import { transitionEnd } from "./helpers/screen";

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(Alert, "alert").mockImplementation();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("caminho completo: cadastra, faz login, fecha o app, volta logado e sai", async () => {
  const account = { id: "1", name: "Fulano", email: "fulano@example.com" };
  const requests = fakeApi(({ url }) =>
    url.endsWith("/users")
      ? { status: 200, data: account }
      : { status: 200, data: { token: "token-novo", user: account } }
  );
  const user = userEvent.setup();
  const app = await render(<App />);

  // cadastro
  await user.press(await screen.findByText("Criar uma conta"));
  await transitionEnd();
  await user.type(screen.getByPlaceholderText("Nome"), "Fulano");
  await user.type(screen.getByPlaceholderText("E-mail"), "fulano@example.com");
  await user.type(screen.getByPlaceholderText("Senha"), "123456");
  await user.press(screen.getByText("Entrar"));
  await screen.findByText("Faça seu Logon");
  await transitionEnd();

  // login
  await user.type(screen.getByPlaceholderText("E-mail"), "fulano@example.com");
  await user.type(screen.getByPlaceholderText("Senha"), "123456");
  await user.press(screen.getByText("Entrar"));
  expect(await screen.findByText("DASHBOARD")).toBeOnTheScreen();

  expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual([
    "POST http://10.0.2.2:3333/users",
    "POST http://10.0.2.2:3333/sessions",
  ]);

  // fecha e abre o app de novo: continua logado
  await app.unmount();
  await render(<App />);
  expect(await screen.findByText("DASHBOARD")).toBeOnTheScreen();

  // sai: volta para o login e, ao reabrir, continua deslogado
  await user.press(screen.getByRole("button", { name: /^sair$/i }));
  expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();

  await screen.unmount();
  await render(<App />);
  expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();
  expect(requests).toHaveLength(2);
});
