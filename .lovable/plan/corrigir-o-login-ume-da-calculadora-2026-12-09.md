# Corrigir o login UME da calculadora

## O que aconteceu
- Desde 12/11 o login dos atendentes na calculadora entra pela "porta" dos analistas internos da UME (analysts / backoffice), não pela porta das assessorias (consultancy).
- Hoje à tarde a UME passou a recusar login por senha nessa porta dos analistas. Por isso funcionava de manhã e parou do nada: nada mudou do nosso lado.
- Os robôs, o IAGO, as consultas e os boletos usam a porta das assessorias e continuam funcionando.

## O que vou fazer
1. Testar o login de um atendente pela porta das assessorias (consultancy), usando junto o acesso da nossa assessoria, no ambiente real da UME.
2. Se aceitar: mudar o login da calculadora para essa porta. Os atendentes entram de novo com o mesmo usuário e senha, e o acordo continua saindo no nome de cada um.
3. Se recusar (atendente sem cadastro nas assessorias): mostrar no quadro "Login UME" uma mensagem clara de que a UME bloqueou o acesso individual e o que pedir a ela, sem trocar silenciosamente para a conta da empresa, porque a regra atual exige o nome do atendente no acordo.
4. Encerrar as sessões antigas, que já não valem, para todos fazerem login de novo.
5. Conferir o login pela calculadora e registrar a regra nova.

## O que preciso de você
- Para o teste do passo 1, um atendente precisa digitar o próprio login no quadro "Login UME" depois da mudança. Não envie senha pelo chat.

## Detalhes técnicos
- Arquivo: supabase/functions/_shared/ume-sessao.ts (URL do token e client usado em pedirToken).
- Trocar realm analysts + client backoffice por realm consultancy + umeClient(amb) (client_id/secret da assessoria), grant_type=password com usuário do atendente; refresh pelo mesmo realm.
- Limpar ume_sessoes_usuario de prd emitidas pelo realm antigo.
- Melhorar a mensagem de erro em ume-login para "unauthorized_client"/"direct access grants".
- Atualizar AGENTS.md com o realm usado no login individual.
