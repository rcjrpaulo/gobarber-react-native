import { KeyboardAvoidingView, TextInput } from "react-native";
import { act, screen } from "@testing-library/react-native";
import { TestInstance } from "test-renderer";

export const RED = "#c53030";
export const DARK = "#232129";

/** Caixa (com a borda) em volta do campo de texto. */
export function fieldBox(placeholder: string): TestInstance {
  return screen.getByPlaceholderText(placeholder).parent as TestInstance;
}

/** Placeholders dos campos que receberam foco, na ordem. */
export function focusedFields(): string[] {
  const focus = TextInput.prototype.focus as unknown as jest.Mock;

  return focus.mock.contexts.map((field) => field.props.placeholder);
}

/** Primeiro elemento, do texto para cima, que tem o estilo pedido. */
export function closestWithStyle(text: string, style: string): TestInstance {
  let element: TestInstance | null = screen.getByText(text);

  while (element) {
    const styles = [element.props.style].flat(Infinity) as object[];

    if (styles.some((item) => item && style in item)) {
      return element;
    }

    element = element.parent;
  }

  throw new Error(`nenhum elemento com ${style} em volta de "${text}"`);
}

/**
 * Observa o KeyboardAvoidingView da tela. Chame antes de renderizar; a função
 * devolvida diz como a tela reage quando o teclado abre.
 */
export function watchKeyboardBehavior(): () => unknown {
  const render = jest.spyOn(KeyboardAvoidingView.prototype, "render");

  return () => {
    const view = render.mock.contexts.at(-1) as KeyboardAvoidingView;

    return view.props.behavior;
  };
}

/**
 * Espera a animação de troca de tela terminar (no Jest ela dura 16 ms), para
 * a atualização do fim da animação acontecer dentro do act.
 */
export async function transitionEnd(): Promise<void> {
  await act(async () => {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 100);
    });
  });
}
