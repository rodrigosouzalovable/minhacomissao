# Calculadora UME sem login individual (provisório)

## Como fica para o atendente
- O quadro "Login UME" deixa de bloquear o uso da calculadora. Aparece só um aviso: "Usando a conta da empresa até a UME liberar o login individual".
- Propostas, PIX, boletos, segunda via de parcela em atraso e criação de acordos voltam a funcionar pela conta da empresa, como o portal e o IAGO já fazem.
- Na UME, os acordos criados nesse período ficam no nome do operador da empresa. No nosso sistema, o acordo continua com o atendente que negociou, para fins de comissão e ranking.
- Quando a UME liberar, basta desligar o modo provisório. Um interruptor só para admin volta o login individual, sem mexer em código.

## Passos
1. Criar uma configuração global "UME: login individual obrigatório", hoje desligada, alterável só por admin.
2. Com ela desligada, boleto, parcela em atraso e acordo usam a sessão do atendente quando existir e, se não existir, a conta da empresa. Clientes do Thiago (Amaral) continuam na conta UME dele.
3. Ajustar o quadro de login na calculadora: login opcional e o aviso do modo provisório.
4. Registrar no histórico de cada boleto ou acordo qual atendente pediu, mesmo saindo pela conta da empresa.
5. Testar a emissão de um boleto e uma consulta sem login e conferir que o atendente fica registrado.

## Detalhes técnicos
- Configuração em uma linha de tabela já existente de config, ou em `ume_config_global (login_individual_obrigatorio boolean)`, com RLS: leitura para staff e escrita para admin.
- `ume-boleto`, `ume-acordo-api` e `ume-parcela-atraso`: quando `sessaoUme` vier vazia e a config estiver desligada, usar o token de `_shared/ume-conta.ts` em vez de `MSG_LOGIN_UME`. `ume-acordo-api` hoje usa a API interna do backoffice com o token do atendente. No modo provisório, ela passa a usar a API oficial com a conta da empresa, que registra o operador da empresa.
- `UmeLoginBox.tsx` lê a config e esconde a exigência.
- AGENTS.md: substituir a regra "sem fallback para a conta da empresa" por "fallback só quando o admin desligar o login individual".
- Sem novo cron nem polling; custo do Cloud inalterado.
