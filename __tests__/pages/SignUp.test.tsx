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

type User = ReturnType<typeof userEvent.setup>;

let alert: jest.SpyInstance;

async function openSignUp(): Promise<User> {
  const user = userEvent.setup();

  await render(<App />);
  await user.press(await screen.findByText("Criar uma conta"));
  await screen.findByText("Crie sua conta");
  await transitionEnd();

  return user;
}

async function fill(
  user: User,
  values: { name?: string; email?: string; password?: string }
): Promise<void> {
  if (values.name) {
    await user.type(screen.getByPlaceholderText("Nome"), values.name);
  }
  if (values.email) {
    await user.type(screen.getByPlaceholderText("E-mail"), values.email);
  }
  if (values.password) {
    await user.type(screen.getByPlaceholderText("Senha"), values.password);
  }
}

/** O botão de enviar do cadastro; a tela usa o texto "Entrar" nele. */
function submitButton(): ReturnType<typeof screen.getByText> {
  return screen.getByText("Entrar");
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
  test("tudo vazio: marca nome, e-mail e senha e não chama a API", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignUp();

    await user.press(submitButton());

    expect(fieldBox("Nome")).toHaveStyle({ borderColor: RED });
    expect(fieldBox("E-mail")).toHaveStyle({ borderColor: RED });
    expect(fieldBox("Senha")).toHaveStyle({ borderColor: RED });
    expect(requests).toEqual([]);
    expect(alert).not.toHaveBeenCalled();
  });

  test("e-mail em formato inválido: marca só o e-mail", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignUp();

    await fill(user, {
      name: "Fulano",
      email: "sem-arroba",
      password: "123456",
    });
    await user.press(submitButton());

    expect(fieldBox("Nome")).toHaveStyle({ borderColor: DARK });
    expect(fieldBox("E-mail")).toHaveStyle({ borderColor: RED });
    expect(fieldBox("Senha")).toHaveStyle({ borderColor: DARK });
    expect(requests).toEqual([]);
  });

  test("senha com menos de 6 caracteres: marca só a senha", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignUp();

    await fill(user, {
      name: "Fulano",
      email: "fulano@example.com",
      password: "12345",
    });
    await user.press(submitButton());

    expect(fieldBox("Nome")).toHaveStyle({ borderColor: DARK });
    expect(fieldBox("E-mail")).toHaveStyle({ borderColor: DARK });
    expect(fieldBox("Senha")).toHaveStyle({ borderColor: RED });
    expect(requests).toEqual([]);
  });
});

describe("cadastro", () => {
  test("com dados válidos cria o usuário, avisa e volta para o login", async () => {
    const requests = fakeApi(() => ({ status: 200, data: { id: "1" } }));
    const user = await openSignUp();

    await fill(user, {
      name: "Fulano",
      email: "fulano@example.com",
      password: "123456",
    });
    await user.press(submitButton());

    expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();
    await transitionEnd();
    expect(screen.queryByText("Crie sua conta")).not.toBeOnTheScreen();
    expect(requests).toEqual([
      {
        method: "POST",
        url: "http://10.0.2.2:3333/users",
        data: {
          name: "Fulano",
          email: "fulano@example.com",
          password: "123456",
        },
      },
    ]);
    expect(alert).toHaveBeenCalledWith(
      "Cadastrado realizado com sucesso!",
      "Você já pode fazer seu logon no GoBarber!"
    );
    // cadastrar não loga ninguém: a pessoa ainda precisa fazer o login
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });

  test("senha com exatamente 6 caracteres é aceita", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignUp();

    await fill(user, {
      name: "Fulano",
      email: "fulano@example.com",
      password: "abcdef",
    });
    await user.press(submitButton());

    expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();
    await transitionEnd();
    expect(requests).toHaveLength(1);
  });

  test("a tecla de enviar do teclado, no campo senha, também cadastra", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignUp();

    await fill(user, { name: "Fulano", email: "fulano@example.com" });
    await user.type(screen.getByPlaceholderText("Senha"), "123456", {
      submitEditing: true,
    });

    expect(await screen.findByText("Faça seu Logon")).toBeOnTheScreen();
    await transitionEnd();
    expect(requests).toHaveLength(1);
  });

  test("quando a API recusa, avisa o erro e continua na tela de cadastro", async () => {
    const log = jest.spyOn(console, "log").mockImplementation();
    fakeApi(() => ({ status: 400, data: { message: "e-mail já usado" } }));
    const user = await openSignUp();

    await fill(user, {
      name: "Fulano",
      email: "fulano@example.com",
      password: "123456",
    });
    await user.press(submitButton());

    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0][0]).toBe(
      "Ocorreu um erro ao fazer cadastro, tente novamente"
    );
    expect(screen.getByText("Crie sua conta")).toBeOnTheScreen();
    expect(log.mock.calls[0][0].message).toBe(
      "Request failed with status code 400"
    );
  });
});

describe("campos e navegação", () => {
  test("nome com iniciais maiúsculas, e-mail sem correção e senha escondida", async () => {
    await openSignUp();

    const name = screen.getByPlaceholderText("Nome");
    const email = screen.getByPlaceholderText("E-mail");
    const password = screen.getByPlaceholderText("Senha");

    expect(name.props.autoCapitalize).toBe("words");
    expect(email.props.keyboardType).toBe("email-address");
    expect(email.props.autoCapitalize).toBe("none");
    expect(email.props.autoCorrect).toBe(false);
    expect(password.props.secureTextEntry).toBe(true);
    expect(password.props.textContentType).toBe("newPassword");
  });

  test("a tecla de avançar leva do nome para o e-mail e do e-mail para a senha", async () => {
    await openSignUp();

    await fireEvent(screen.getByPlaceholderText("Nome"), "submitEditing");
    await fireEvent(screen.getByPlaceholderText("E-mail"), "submitEditing");

    expect(focusedFields()).toEqual(["E-mail", "Senha"]);
  });

  test("'Voltar para logon' volta para a tela de login sem cadastrar", async () => {
    const requests = fakeApi(() => ({ status: 200 }));
    const user = await openSignUp();

    await user.press(screen.getByText("Voltar para logon"));
    await transitionEnd();

    expect(screen.getByText("Faça seu Logon")).toBeOnTheScreen();
    expect(screen.queryByText("Crie sua conta")).not.toBeOnTheScreen();
    expect(requests).toEqual([]);
  });
});

describe("layout", () => {
  test("o botão do rodapé respeita a área segura de baixo do aparelho", async () => {
    jest
      .mocked(useSafeAreaInsets)
      .mockReturnValue({ top: 0, right: 0, bottom: 34, left: 0 });

    await openSignUp();

    expect(closestWithStyle("Voltar para logon", "paddingBottom")).toHaveStyle({
      paddingTop: 16,
      paddingBottom: 16 + 34,
    });
  });

  test("o formulário deixa espaço para o botão do rodapé e para o teclado conforme a plataforma", async () => {
    const keyboardBehavior = watchKeyboardBehavior();
    await openSignUp();

    const expected = Platform.select({
      android: { paddingBottom: 150, behavior: undefined },
      default: { paddingBottom: 40, behavior: "padding" },
    });

    expect(closestWithStyle("Crie sua conta", "paddingBottom")).toHaveStyle({
      paddingBottom: expected.paddingBottom,
    });
    expect(keyboardBehavior()).toBe(expected.behavior);
  });
});
