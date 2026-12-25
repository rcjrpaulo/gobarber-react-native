import * as Yup from "yup";

import getValidationErrors from "../../src/utils/getValidationErrors";

async function validationErrorOf(
  schema: Yup.Schema,
  data: unknown
): Promise<Yup.ValidationError> {
  try {
    await schema.validate(data, { abortEarly: false });
  } catch (err) {
    if (err instanceof Yup.ValidationError) {
      return err;
    }
  }

  throw new Error("o schema deveria ter recusado os dados");
}

test("devolve a mensagem de erro de cada campo recusado pelo Yup", async () => {
  const schema = Yup.object().shape({
    name: Yup.string().required("Nome obrigatório"),
    email: Yup.string().required().email("Digite um E-mail válido"),
    password: Yup.string().min(6, "No mínimo 6 digitos"),
  });

  const err = await validationErrorOf(schema, {
    name: "",
    email: "sem-arroba",
    password: "123",
  });

  expect(getValidationErrors(err)).toEqual({
    name: "Nome obrigatório",
    email: "Digite um E-mail válido",
    password: "No mínimo 6 digitos",
  });
});

test("ignora erro que não pertence a nenhum campo", async () => {
  const schema = Yup.object()
    .shape({ email: Yup.string().required("E-mail obrigatório") })
    .test("formulario", "Formulário inválido", () => false);

  const err = await validationErrorOf(schema, { email: "" });

  expect(err.inner.map((inner) => inner.message)).toContain(
    "Formulário inválido"
  );
  expect(getValidationErrors(err)).toEqual({ email: "E-mail obrigatório" });
});
