import { assertEquals } from 'jsr:@std/assert';
import { principalExatoIago } from './iago-principal.ts';
import { planoAcordoIago, totalAcordoConfere } from './iago-acordo-auto.ts';

for (const caso of [{ principal: 1051.75, relatorio: 1052, total: 1156.93 }, { principal: 1682.67, relatorio: 1683, total: 1850.94 }]) {
  Deno.test(`principal SFTP ${caso.principal} preserva centavos no resumo e fechamento`, () => {
    const principal = principalExatoIago(caso.relatorio, [{ valor: caso.principal }]);
    assertEquals(principal, caso.principal);
    const plano = planoAcordoIago('10x', principal!, '2027-01-07', '2027-01-02');
    assertEquals(plano.ok && plano.total, caso.total);
    assertEquals(plano.ok && totalAcordoConfere(plano, caso.total), true);
    assertEquals(plano.ok && totalAcordoConfere(plano, caso.total - 1), false);
  });
}
Deno.test('soma os centavos de todas as parcelas sem tolerância no total', () => {
  assertEquals(principalExatoIago(1052, [{ valor: '500.10' }, { valor: '551.65' }]), 1051.75);
});
Deno.test('valor de outra carteira ou relatório divergente não autoriza desconto antigo', () => {
  assertEquals(principalExatoIago(1200, [{ valor: 1051.75 }]), 1200);
  assertEquals(principalExatoIago(null, [{ valor: 1051.75 }]), null);
  assertEquals(principalExatoIago(1200, [{ valor: 'inválido' }]), 1200);
});