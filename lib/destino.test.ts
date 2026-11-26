import { expect, test } from "vitest";
import { destinoSeguro } from "./destino";

const O = "https://app.test";

test("mantém caminhos internos", () => {
  expect(destinoSeguro("/primeiro-acesso", O).href).toBe(`${O}/primeiro-acesso`);
  expect(destinoSeguro(null, O).href).toBe(`${O}/dashboard`);
});

test("bloqueia redirecionamento para fora", () => {
  for (const n of ["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "javascript:alert(1)"]) {
    expect(destinoSeguro(n, O).href).toBe(`${O}/dashboard`);
  }
});
