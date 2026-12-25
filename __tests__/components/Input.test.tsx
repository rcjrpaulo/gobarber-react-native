import React, { createRef } from "react";
import { TextInput } from "react-native";
import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
} from "@testing-library/react-native";
import { Form } from "@unform/mobile";
import { FormHandles } from "@unform/core";
import { TestInstance } from "test-renderer";

import Input, { InputRef } from "../../src/components/Input";

const ORANGE = "#ff9000";
const GRAY = "#666360";
const RED = "#c53030";
const DARK = "#232129";

interface Rendered {
  form: React.RefObject<FormHandles | null>;
  input: React.RefObject<InputRef | null>;
  onSubmit: jest.Mock;
  field(): TestInstance;
  box(): TestInstance;
  icon(): TestInstance;
}

async function renderInput(initialData?: object): Promise<Rendered> {
  const form = createRef<FormHandles>();
  const input = createRef<InputRef>();
  const onSubmit = jest.fn();

  await render(
    <Form ref={form} onSubmit={onSubmit} initialData={initialData}>
      <Input ref={input} name="email" icon="mail" placeholder="E-mail" />
    </Form>
  );

  const field = (): TestInstance => screen.getByPlaceholderText("E-mail");
  const box = (): TestInstance => field().parent as TestInstance;
  const icon = (): TestInstance => box().children[0] as TestInstance;

  return { form, input, onSubmit, field, box, icon };
}

function nativeCalls(method: "focus" | "clear" | "setNativeProps"): unknown[] {
  const mock = TextInput.prototype[method] as unknown as jest.Mock;

  return mock.mock.calls.map((args, index) => ({
    placeholder: mock.mock.contexts[index].props.placeholder,
    args,
  }));
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("valor do campo", () => {
  test("o que a pessoa digita vai para os dados do formulário", async () => {
    const { form, field, onSubmit } = await renderInput();
    const user = userEvent.setup();

    await user.type(field(), "fulano@example.com");
    await act(async () => form.current?.submitForm());

    expect(onSubmit.mock.calls[0][0]).toEqual({ email: "fulano@example.com" });
  });

  test("sem digitar nada, o campo vale texto vazio", async () => {
    const { form, onSubmit } = await renderInput();

    await act(async () => form.current?.submitForm());

    expect(onSubmit.mock.calls[0][0]).toEqual({ email: "" });
  });

  test("o valor inicial do formulário aparece no campo e é enviado", async () => {
    const { form, field, onSubmit } = await renderInput({
      email: "salvo@example.com",
    });

    expect(field()).toHaveDisplayValue("salvo@example.com");

    await act(async () => form.current?.submitForm());

    expect(onSubmit.mock.calls[0][0]).toEqual({ email: "salvo@example.com" });
  });

  test("o formulário consegue trocar o valor do campo", async () => {
    const { form, onSubmit } = await renderInput();

    await act(async () => {
      form.current?.setFieldValue("email", "novo@example.com");
    });

    expect(nativeCalls("setNativeProps")).toEqual([
      { placeholder: "E-mail", args: [{ text: "novo@example.com" }] },
    ]);

    await act(async () => form.current?.submitForm());

    expect(onSubmit.mock.calls[0][0]).toEqual({ email: "novo@example.com" });
  });

  test("o formulário consegue limpar o campo", async () => {
    const { form, field, onSubmit } = await renderInput();
    const user = userEvent.setup();
    await user.type(field(), "fulano@example.com");

    await act(async () => form.current?.clearField("email"));

    expect(nativeCalls("clear")).toEqual([{ placeholder: "E-mail", args: [] }]);

    await act(async () => form.current?.submitForm());

    expect(onSubmit.mock.calls[0][0]).toEqual({ email: "" });
  });
});

describe("aparência", () => {
  test("parado e vazio: borda escura e ícone cinza", async () => {
    const { box, icon } = await renderInput();

    expect(box()).toHaveStyle({ borderColor: DARK });
    expect(icon()).toHaveStyle({ color: GRAY });
  });

  test("usa a fonte RobotoSlab-Regular e teclado escuro", async () => {
    const { field } = await renderInput();

    expect(field()).toHaveStyle({ fontFamily: "RobotoSlab-Regular" });
    expect(field().props.keyboardAppearance).toBe("dark");
    expect(field().props.placeholderTextColor).toBe(GRAY);
  });

  test("com foco: borda e ícone laranja", async () => {
    const { field, box, icon } = await renderInput();

    await fireEvent(field(), "focus");

    expect(box()).toHaveStyle({ borderColor: ORANGE });
    expect(icon()).toHaveStyle({ color: ORANGE });
  });

  test("ao sair do campo vazio, volta para borda escura e ícone cinza", async () => {
    const { field, box, icon } = await renderInput();

    await fireEvent(field(), "focus");
    await fireEvent(field(), "blur");

    expect(box()).toHaveStyle({ borderColor: DARK });
    expect(icon()).toHaveStyle({ color: GRAY });
  });

  test("ao sair do campo preenchido, o ícone continua laranja", async () => {
    const { field, box, icon } = await renderInput();
    const user = userEvent.setup();

    await user.type(field(), "fulano@example.com");

    expect(box()).toHaveStyle({ borderColor: DARK });
    expect(icon()).toHaveStyle({ color: ORANGE });
  });

  test("com erro de validação: borda vermelha", async () => {
    const { form, box } = await renderInput();

    await act(async () => {
      form.current?.setErrors({ email: "E-mail obrigatório" });
    });

    expect(box()).toHaveStyle({ borderColor: RED });
  });

  test("com erro e com foco: a borda laranja do foco ganha", async () => {
    const { form, field, box } = await renderInput();

    await act(async () => {
      form.current?.setErrors({ email: "E-mail obrigatório" });
    });
    await fireEvent(field(), "focus");

    expect(box()).toHaveStyle({ borderColor: ORANGE });
  });
});

test("quem usa o campo consegue colocar o foco nele", async () => {
  const { input } = await renderInput();

  input.current?.focus();

  expect(nativeCalls("focus")).toEqual([{ placeholder: "E-mail", args: [] }]);
});
