import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { AuthProvider, useAuth } from "../../src/hooks/auth";
import { fakeApi } from "../helpers/api";

const TOKEN_KEY = "@GoBarber:token";
const USER_KEY = "@GoBarber:user";

const user = { id: "1", name: "Fulano", email: "fulano@example.com" };

async function renderAuth(): Promise<{
  current: ReturnType<typeof useAuth>;
}> {
  const { result } = await renderHook(() => useAuth(), {
    wrapper: AuthProvider,
  });

  await waitFor(() => expect(result.current.loading).toBe(false));

  return result;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("ao abrir o app", () => {
  test("fica carregando até terminar de ler o aparelho", async () => {
    let finishReading: (stored: Record<string, string | null>) => void = () =>
      undefined;
    const reading = new Promise<Record<string, string | null>>((resolve) => {
      finishReading = resolve;
    });
    jest.spyOn(AsyncStorage, "getMany").mockReturnValueOnce(reading);

    const { result } = await renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.loading).toBe(true);
    expect(result.current.user).toBeUndefined();

    await act(async () => {
      finishReading({ [TOKEN_KEY]: null, [USER_KEY]: null });
    });

    expect(result.current.loading).toBe(false);
  });

  test("sem nada salvo, ninguém está logado", async () => {
    const auth = await renderAuth();

    expect(auth.current.user).toBeUndefined();
  });

  test("com token e usuário salvos, a sessão volta sem pedir login", async () => {
    await AsyncStorage.setMany({
      [TOKEN_KEY]: "token-salvo",
      [USER_KEY]: JSON.stringify(user),
    });

    const auth = await renderAuth();

    expect(auth.current.user).toEqual(user);
  });

  test.each([
    ["só o token", { [TOKEN_KEY]: "token-salvo" }],
    ["só o usuário", { [USER_KEY]: JSON.stringify(user) }],
  ])("com %s salvo, a sessão não volta", async (_, stored) => {
    await AsyncStorage.setMany(stored);

    const auth = await renderAuth();

    expect(auth.current.user).toBeUndefined();
  });
});

describe("login", () => {
  test("envia e-mail e senha para /sessions, guarda token e usuário e loga", async () => {
    const requests = fakeApi(() => ({
      status: 200,
      data: { token: "token-novo", user },
    }));
    const auth = await renderAuth();

    await act(() =>
      auth.current.signIn({ email: "fulano@example.com", password: "123456" })
    );

    expect(requests).toEqual([
      {
        method: "POST",
        url: "http://10.0.2.2:3333/sessions",
        data: { email: "fulano@example.com", password: "123456" },
      },
    ]);
    expect(auth.current.user).toEqual(user);
    expect(await AsyncStorage.getItem(TOKEN_KEY)).toBe("token-novo");
    expect(
      JSON.parse((await AsyncStorage.getItem(USER_KEY)) as string)
    ).toEqual(user);
  });

  test("quando a API recusa, o erro sobe e nada é guardado", async () => {
    fakeApi(() => ({ status: 401, data: { message: "credenciais erradas" } }));
    const auth = await renderAuth();

    await expect(
      act(() =>
        auth.current.signIn({ email: "fulano@example.com", password: "errada" })
      )
    ).rejects.toThrow("Request failed with status code 401");

    expect(auth.current.user).toBeUndefined();
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });
});

describe("logout", () => {
  test("apaga token e usuário do aparelho e desloga", async () => {
    await AsyncStorage.setMany({
      [TOKEN_KEY]: "token-salvo",
      [USER_KEY]: JSON.stringify(user),
      "outra-chave": "fica",
    });
    const auth = await renderAuth();

    await act(async () => auth.current.signOut());

    expect(auth.current.user).toBeUndefined();
    expect(await AsyncStorage.getAllKeys()).toEqual(["outra-chave"]);
  });
});

test("useAuth fora do AuthProvider avisa com um erro claro", async () => {
  const consoleError = jest.spyOn(console, "error").mockImplementation();

  await expect(renderHook(() => useAuth())).rejects.toThrow(
    "useAuth must be used within an AuthProvider"
  );

  consoleError.mockRestore();
});
