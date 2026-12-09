# Manter a bolinha de não lida quando o IAGO responde

## O que muda para você
No Inbox Meta Oficial, quando o cliente manda mensagem e só o IAGO responde, a conversa continua com a bolinha de não lida. Ela só some quando um atendente responde, quando você dispensa manualmente ou pelas regras que já existem hoje para mensagens humanas.

## Como fica
- Resposta do IAGO (inclusive boleto/PIX enviado por ele): bolinha continua.
- Retomadas automáticas do IAGO (2h, 12h, 23h): bolinha continua.
- Resposta de atendente: bolinha some, como hoje.
- Abrir a conversa: continua sem apagar a bolinha.
- Disparos de campanha e lembretes: sem mudança.

## Detalhes técnicos
- Hoje o gatilho `meta_concluir_nao_lido_apos_saida` zera `nao_lido` em qualquer saída sem erro. Nova migração: ignorar saídas com `origem_envio = 'iago'` (não zerar `nao_lido` nem avançar `ultima_msg_saida_em`, para que novas entradas continuem somando).
- `iago-followup-tick`: remover o update que força `nao_lido = 0` após o follow-up.
- `InboxMeta.tsx` (atualização ao vivo): não zerar `nao_lido` localmente quando a saída recebida tiver `origem_envio = 'iago'`.
- Teste PGlite: saída do IAGO mantém não lida; saída humana zera; nova entrada após resposta do IAGO soma.
- Sem novos agendamentos, consultas ou custo extra.
- Registrar regra em memória e no AGENTS.md.
