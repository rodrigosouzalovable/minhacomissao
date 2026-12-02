# Avisos do admin só pela 9590 (reserva 62 98275-5786)

## O que acontece hoje
- Os avisos vão para o seu WhatsApp por rodízio entre todas as instâncias UAZAPI ativas e conectadas, porque nenhuma instância está marcada como exclusiva para avisos.
- Por isso a AMARAL 62 8246-4937, do Thiago, também entra no rodízio.
- Alguns relatórios usam outro caminho de envio, que também faz rodízio entre todas as instâncias ativas.

## O que muda
1. Todo aviso destinado ao seu número sai apenas pela instância **9590**.
2. Se a 9590 estiver desconectada, o aviso sai pela instância do número **62 98275-5786**. No sistema ela aparece como "Alerta de Promo • Ofertas & Cupons ML".
3. Se as duas estiverem desconectadas, o aviso fica registrado como não entregue e não sai por nenhum outro número. O rodízio com as demais instâncias acaba.
4. Instâncias de parceiros Meta, como a do Thiago, ficam bloqueadas para avisos do admin, mesmo que alguém as configure por engano.
5. O relatório do Thiago continua saindo pela instância dele, só para os três números dele, como já funciona.

## Detalhes técnicos
- `admin_notificacoes_config`: preencher `instancia_fixa_id` com a 9590 (523ddc98…) e criar a coluna `instancia_reserva_id`, preenchida com a 62 98275-5786 (a04674bd…).
- `process-admin-notification-queue`: os candidatos passam a ser somente `[fixa, reserva]`, nessa ordem e conectados. Sem fallback para outras instâncias e sem rodízio por `ultima_instancia_id`.
- `_shared/notificar-numeros.ts`: os envios diretos ao número do admin seguem a mesma regra de fixa e reserva. Destinatários que não são o admin mantêm o comportamento atual.
- Bloqueio: excluir instâncias cujo dono tem a tag parceiro Meta, ou cujo `user_id` não é o do admin.
- Deploy das funções afetadas e verificação no `admin_notificacoes_log` de que o próximo aviso usou a 9590.
- Registrar a regra na memória (avisos do admin: 9590, reserva 62 98275-5786, nunca parceiros) e no AGENTS.md.
