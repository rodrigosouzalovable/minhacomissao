import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { usaOdres0202, ehFimDeSemanaBRT } from "./odres-0202.ts";

const cpfs = ["11111111111", "22222222222", "12345678909", "98765432100"];

Deno.test("sábado e domingo BRT: todo acordo ODRES vai pelo 0202", () => {
  for (const d of ["2026-12-05T15:00:00Z", "2026-12-06T23:00:00Z", "2026-12-05T03:00:00Z"])
    for (const c of cpfs) assertEquals(usaOdres0202(c, new Date(d)), true);
});

Deno.test("sexta 23h BRT (sábado UTC) ainda é dia útil", () => {
  assertEquals(ehFimDeSemanaBRT(new Date("2026-12-05T02:00:00Z")), false);
  assertEquals(ehFimDeSemanaBRT(new Date("2026-12-07T02:30:00Z")), true); // domingo 23h30 BRT
});

Deno.test("dia útil mantém divisão por CPF", () => {
  const seg = new Date("2026-12-07T15:00:00Z");
  const r = cpfs.map((c) => usaOdres0202(c, seg));
  assertEquals(r, cpfs.map((c) => usaOdres0202(c, new Date("2026-12-08T15:00:00Z"))));
  assertEquals(r.includes(true) && r.includes(false), true);
});
