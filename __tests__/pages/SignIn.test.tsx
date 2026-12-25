import React from "react";
import { Alert, Platform } from "react-native";
import {
  fireEvent,
  render,
  screen,
  userEvent,
} from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import App from "../../src/App";
import { fakeApi } from "../helpers/api";
import {
  DARK,
  RED,
  closestWithStyle,
  fieldBox,
  focusedFields,
  transitionEnd,
  watchKeyboardBehavior,
} from "../helpers/screen";

const account = { id: "1", name: "Fulano", email: "fulano@example.com" };

let alert: jest.SpyInstance;

async function openSignIn(): Promise<ReturnType<typeof userEvent.setup>> {
  await render(<App />);
  await screen.findByText("Faça seu Logon");

  return userEvent.setup();
}

beforeEach(async () => {
  jest.clearAllMocks();
  alert = jest.spyOn(Alert, "alert").mockImplementation();
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("validação do formulário", () => {
  test("sem e-mail e sem senha: marca os dois campos e não chama a API", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignIn();

    await user.press(screen.getByText("Entrar"));

    expect(fieldBox("E-mail")).toHaveStyle({ borderColor: RED });
    expect(fieldBox("Senha")).toHaveStyle({ borderColor: RED });
    expect(requests).toEqual([]);
    expect(alert).not.toHaveBeenCalled();
  });

  test("e-mail em formato inválido: marca só o e-mail e não chama a API", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignIn();

    await user.type(screen.getByPlaceholderText("E-mail"), "sem-arroba");
    await user.type(screen.getByPlaceholderText("Senha"), "123456");
    await user.press(screen.getByText("Entrar"));

    expect(fieldBox("E-mail")).toHaveStyle({ borderColor: RED });
    expect(fieldBox("Senha")).toHaveStyle({ borderColor: DARK });
    expect(requests).toEqual([]);
  });

  test("e-mail certo e senha vazia: marca só a senha", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignIn();

    await user.type(
      screen.getByPlaceholderText("E-mail"),
      "fulano@example.com"
    );
    await user.press(screen.getByText("Entrar"));

    expect(fieldBox("E-mail")).toHaveStyle({ borderColor: DARK });
    expect(fieldBox("Senha")).toHaveStyle({ borderColor: RED });
    expect(requests).toEqual([]);
  });

  test("corrigir os campos e enviar de novo limpa as marcas de erro", async () => {
    fakeApi(() => ({ status: 401 }));
    const user = await openSignIn();
    await user.press(screen.getByText("Entrar"));

    await user.type(
      screen.getByPlaceholderText("E-mail"),
      "fulano@example.com"
    );
    await user.type(screen.getByPlaceholderText("Senha"), "123456");
    await user.press(screen.getByText("Entrar"));

    expect(fieldBox("E-mail")).toHaveStyle({ borderColor: DARK });
    expect(fieldBox("Senha")).toHaveStyle({ borderColor: DARK });
  });
});

describe("login", () => {
  test("com dados válidos entra no app e guarda a sessão", async () => {
    const requests = fakeApi(() => ({
      status: 200,
      data: { token: "token-novo", user: account },
    }));
    const user = await openSignIn();

    await user.type(
      screen.getByPlaceholderText("E-mail"),
      "fulano@example.com"
    );
    await user.type(screen.getByPlaceholderText("Senha"), "123456");
    await user.press(screen.getByText("Entrar"));

    expect(await screen.findByText("DASHBOARD")).toBeOnTheScreen();
    expect(screen.queryByText("Faça seu Logon")).not.toBeOnTheScreen();
    expect(requests).toEqual([
      {
        method: "POST",
        url: "http://10.0.2.2:3333/sessions",
        data: { email: "fulano@example.com", password: "123456" },
      },
    ]);
    expect(await AsyncStorage.getItem("@GoBarber:token")).toBe("token-novo");
    expect(alert).not.toHaveBeenCalled();
  });

  test("a tecla de enviar do teclado, no campo senha, também faz o login", async () => {
    fakeApi(() => ({
      status: 200,
      data: { token: "token-novo", user: account },
    }));
    const user = await openSignIn();

    await user.type(
      screen.getByPlaceholderText("E-mail"),
      "fulano@example.com"
    );
    await user.type(screen.getByPlaceholderText("Senha"), "123456", {
      submitEditing: true,
    });

    expect(await screen.findByText("DASHBOARD")).toBeOnTheScreen();
  });

  test("quando a API recusa, avisa o erro e continua na tela de login", async () => {
    fakeApi(() => ({ status: 401, data: { message: "credenciais erradas" } }));
    const user = await openSignIn();

    await user.type(
      screen.getByPlaceholderText("E-mail"),
      "fulano@example.com"
    );
    await user.type(screen.getByPlaceholderText("Senha"), "errada");
    await user.press(screen.getByText("Entrar"));

    expect(alert).toHaveBeenCalledWith(
      "Erro na autenticação",
      "Ocorreu um erro ao fazer login, cheque as credenciais."
    );
    expect(screen.getByText("Faça seu Logon")).toBeOnTheScreen();
    expect(screen.queryByText("DASHBOARD")).not.toBeOnTheScreen();
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });
});

describe("campos e navegação", () => {
  test("o e-mail usa teclado de e-mail sem correção e a senha fica escondida", async () => {
    await openSignIn();

    const email = screen.getByPlaceholderText("E-mail");
    const password = screen.getByPlaceholderText("Senha");

    expect(email.props.keyboardType).toBe("email-address");
    expect(email.props.autoCapitalize).toBe("none");
    expect(email.props.autoCorrect).toBe(false);
    expect(password.props.secureTextEntry).toBe(true);
  });

  test("a tecla de avançar do e-mail leva o foco para a senha", async () => {
    await openSignIn();

    await fireEvent(screen.getByPlaceholderText("E-mail"), "submitEditing");

    expect(focusedFields()).toEqual(["Senha"]);
  });

  test("'Criar uma conta' abre a tela de cadastro", async () => {
    const user = await openSignIn();

    await user.press(screen.getByText("Criar uma conta"));

    expect(await screen.findByText("Crie sua conta")).toBeOnTheScreen();
    await transitionEnd();
  });

  test("'Esqueci minha senha' ainda não faz nada além de registrar o toque", async () => {
    const log = jest.spyOn(console, "log").mockImplementation();
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignIn();

    await user.press(screen.getByText("Esqueci minha senha"));

    expect(log).toHaveBeenCalledWith("esqueci a senha");
    expect(requests).toEqual([]);
    expect(screen.getByText("Faça seu Logon")).toBeOnTheScreen();
  });
});

describe("layout", () => {
  test("o botão do rodapé respeita a área segura de baixo do aparelho", async () => {
    jest
      .mocked(useSafeAreaInsets)
      .mockReturnValue({ top: 0, right: 0, bottom: 34, left: 0 });

    await openSignIn();

    expect(closestWithStyle("Criar uma conta", "paddingBottom")).toHaveStyle({
      paddingTop: 16,
      paddingBottom: 16 + 34,
    });
  });

  test("o formulário deixa espaço para o botão do rodapé e para o teclado conforme a plataforma", async () => {
    const keyboardBehavior = watchKeyboardBehavior();
    await openSignIn();

    const expected = Platform.select({
      android: { paddingBottom: 150, behavior: undefined },
      default: { paddingBottom: 40, behavior: "padding" },
    });

    expect(closestWithStyle("Faça seu Logon", "paddingBottom")).toHaveStyle({
      paddingBottom: expected.paddingBottom,
    });
    expect(keyboardBehavior()).toBe(expected.behavior);
  });
});
