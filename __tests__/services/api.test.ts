import api from "../../src/services/api";

test("o app fala com a API local na porta 3333, vista de dentro do emulador Android", () => {
  expect(api.defaults.baseURL).toBe("http://10.0.2.2:3333");
});
