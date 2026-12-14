# Parar lembretes da Novo Mundo a partir de 15/12/2026

A partir de amanhã nenhum cliente da Novo Mundo recebe lembrete ou cobrança automática. UME e Odres Cred continuam exatamente como hoje.

## O que deixa de sair para a Novo Mundo
- Lembrete preventivo (vence hoje / amanhã / segunda).
- Lembretes de atraso (D+1, D+3, D+10, D+20, D+30...).
- Repescagem da 1ª parcela (D+1 a D+3).
- Recuperação de acordos com parcela vencida.

## O que não muda
- Acordos, parcelas e histórico da Novo Mundo continuam salvos e visíveis.
- Campanhas, lembretes e repescagens da UME e da Odres Cred seguem iguais.
- O IAGO continua respondendo se um cliente da Novo Mundo escrever, sem oferecer novo boleto (regra do prazo de 14/12 mantida).

## Detalhes técnicos
- `_shared/credor-acordo.ts`: nova lista `EMPRESAS_COBRANCA_ATIVA` (`mundo_da_moda`, `odres_cred`) com data de corte `NOVO_MUNDO_FIM_COBRANCA = '2026-12-15'` (BRT); helper puro `empresaComCobrancaAtiva(empresa, hojeBRT)`.
- `recuperacao-quebrados-auto`: `EMPRESAS_RECUPERACAO` passa a usar a lista ativa (afeta preventivo, atraso e recuperação).
- `_shared/repescagem-primeira-parcela.ts` e `_shared/lembrete-preventivo.ts`: ignorar `ume_novo_mundo`.
- `check-payment-reminders`: adicionar `empresa` ao select de `acordos` e filtrar `.in('acordos.empresa', ativas)` (hoje ele não filtra credor e usa texto "Lojas Novo Mundo").
- Testes: Novo Mundo bloqueado a partir de 15/12, UME/Odres liberados.
- Deploy das funções alteradas; memória `finance/novo-mundo-encerramento-14-12.md` atualizada ("sem lembretes/cobrança a partir de 15/12; projeções de comissão sem Novo Mundo") e regra no `AGENTS.md`.
- Sem custo extra: só remove envios.
