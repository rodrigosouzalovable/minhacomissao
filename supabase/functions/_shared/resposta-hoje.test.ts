import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { respostaPagamentoHoje as r } from "./iago.ts";
Deno.test("curtos sim", () => { for (const t of ["Ss","s","Simm","aham","👍","sim sim"]) assertEquals(r(t), "sim", t); });
Deno.test("curtos nao", () => { for (const t of ["nn","N","hoje não"]) assertEquals(r(t), "nao", t); });
Deno.test("ambiguo", () => assertEquals(r("talvez"), "indefinido"));
