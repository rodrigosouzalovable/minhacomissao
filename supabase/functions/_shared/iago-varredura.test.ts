import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { elegivelVarredura as e } from "./iago-varredura.ts";
const agora = Date.now();
const base = { entradaId: "x", texto: "FALAR COM ATENDENTE", entradaEm: agora - 10 * 60_000, ultimaSaidaEm: agora - 12 * 60_000, processadas: [], jaVarrida: null, agora };
Deno.test("sem resposta entra", () => assertEquals(e(base), true));
Deno.test("respondida sai", () => assertEquals(e({ ...base, ultimaSaidaEm: agora - 60_000 }), false));
Deno.test("recente sai", () => assertEquals(e({ ...base, entradaEm: agora - 60_000 }), false));
Deno.test("processada sai", () => assertEquals(e({ ...base, processadas: ["x"] }), false));
Deno.test("ja varrida sai", () => assertEquals(e({ ...base, jaVarrida: "x" }), false));
Deno.test("SAIR/bloqueio/automatica saem", () => {
  for (const t of ["SAIR", "BLOQUEAR CONTATO", "Não sou a cliente", "Agradecemos sua mensagem. Não estamos disponíveis"]) assertEquals(e({ ...base, texto: t }), false, t);
});
