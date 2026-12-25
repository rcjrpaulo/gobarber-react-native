import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import App from "../src/App";
import api from "../src/services/api";

jest.mock("../src/services/api", () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

const post = api.post as jest.Mock;

beforeEach(async () => {
  post.mockReset();
  await AsyncStorage.clear();
});

test("renders the sign in screen", async () => {
  await render(<App />);

  expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();
});

test("shows validation errors and does not call the api", async () => {
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByText("Entrar"));

  expect(post).not.toHaveBeenCalled();
  expect(screen.getByText("Faça seu Logon")).toBeOnTheScreen();
});

test("signs in and shows the dashboard", async () => {
  post.mockResolvedValue({
    data: { token: "token-123", user: { name: "Fulano" } },
  });

  const user = userEvent.setup();
  await render(<App />);

  await user.type(
    await screen.findByPlaceholderText("E-mail"),
    "fulano@example.com"
  );
  await user.type(screen.getByPlaceholderText("Senha"), "123456");
  await user.press(screen.getByText("Entrar"));

  expect(await screen.findByText("DASHBOARD")).toBeOnTheScreen();
  expect(post).toHaveBeenCalledWith("sessions", {
    email: "fulano@example.com",
    password: "123456",
  });
  expect(await AsyncStorage.getItem("@GoBarber:token")).toBe("token-123");
});
