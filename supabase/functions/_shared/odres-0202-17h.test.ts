import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { ehDepoisDas17BRT } from "./odres-0202.ts";
Deno.test("16h59 BRT ainda não usa o 0202", () => assertEquals(ehDepoisDas17BRT(new Date("2026-12-15T19:59:00Z")), false));
Deno.test("17h00 BRT em diante usa o 0202", () => assertEquals(ehDepoisDas17BRT(new Date("2026-12-15T20:00:00Z")), true));
Deno.test("23h59 BRT usa o 0202", () => assertEquals(ehDepoisDas17BRT(new Date("2026-12-16T02:59:00Z")), true));
Deno.test("08h BRT não usa", () => assertEquals(ehDepoisDas17BRT(new Date("2026-12-15T11:00:00Z")), false));
