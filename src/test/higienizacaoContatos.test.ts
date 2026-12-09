import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function classify(text: string) {
  return JSON.parse(execFileSync("python3", ["-c",
    "import sys,json;sys.path.insert(0,'scripts');from classificar_contato import classify;print(json.dumps(classify(sys.argv[1]),ensure_ascii=False))", text], { encoding: "utf8" }));
}

describe("higienização conservadora de contatos", () => {
  it("identifica declaração clara de que não conhece a pessoa", () => {
    expect(classify("Não conheço essa pessoa")[0]).toBe("confirmado");
  });
  it("identifica declaração de número errado", () => {
    expect(classify("Número errado")[0]).toBe("confirmado");
  });
  it("não trata contestação de pagamento como identidade errada", () => {
    expect(classify("Não sou obrigado a pagar")).toBeNull();
  });
  it("não confirma contato errado por citar a loja da compra", () => {
    expect(classify("Comprei meu aparelho na Casa do Celular")).toBeNull();
  });
  it("separa resposta comercial de loja para revisão", () => {
    expect(classify("Casa do Celular agradece seu contato")[0]).toBe("revisar");
  });
  it("não confunde desconhecer o acordo com desconhecer o cliente", () => {
    expect(classify("Não conheço este acordo")[0]).toBe("revisar");
  });
  it("não confirma por queixa sobre envio de boleto a outra pessoa", () => {
    expect(classify("Mandaram meu boleto para pessoa errada, meu e-mail está certo")[0]).toBe("revisar");
  });
  it("separa vendedor que menciona cadastro para revisão", () => {
    expect(classify("Sou vendedor e cadastraram meu número para o cliente")[0]).toBe("revisar");
  });
});