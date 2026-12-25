import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";

import Button from "../../src/components/Button";

test("mostra o texto e avisa quando é tocado", async () => {
  const onPress = jest.fn();
  const user = userEvent.setup();
  await render(<Button onPress={onPress}>Entrar</Button>);

  await user.press(screen.getByText("Entrar"));

  expect(onPress).toHaveBeenCalledTimes(1);
});
