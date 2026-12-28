# Limitar o Iago e os atendentes a 10x, reservando 18x ao proprietário

## Regra confirmada
- O Iago poderá apresentar, conduzir e formalizar somente à vista ou parcelas até 10x, mantendo as opções pares, a parcela mínima e as validações financeiras atuais.
- Somente o usuário do proprietário poderá enviar manualmente condições de 12x a 18x. Os demais atendentes ficam limitados a 10x, mesmo quando a equipe tiver teto configurado maior.
- Campanhas, portal público, valores, periodicidade mensal e acordos já formalizados não serão alterados. Mensagens históricas também serão preservadas.

## Diagnóstico confirmado
- A imagem enviada mostra o Iago oferecendo 12x, 14x, 16x e 18x.
- O limite central do Iago está atualmente em 18x e alimenta a geração de opções, as propostas prontas, o fechamento automático e os filtros de segurança.
- A calculadora manual usa hoje o teto da equipe, sem diferenciar o proprietário dos demais atendentes; a validação do lançamento no servidor também considera somente esse teto da equipe.

## Mudanças
1. Reduzir o limite central do Iago para 10x e aplicar esse valor em todas as apresentações e confirmações automáticas.
2. Impedir que propostas antigas, textos da IA ou retomadas automáticas façam o Iago oferecer ou formalizar 11x a 18x. Uma escolha acima de 10x deve ser recusada antes de qualquer consulta ou operação financeira.
3. Atualizar a resposta de recusa da condição máxima para reconhecer 10x como o teto do Iago.
4. Calcular um teto manual efetivo por usuário: o proprietário mantém o teto da equipe até 18x; os demais usuários recebem no máximo 10x, respeitando também um teto de equipe menor.
5. Aplicar o mesmo teto manual na tela e na validação do servidor antes de simular ou efetivar um acordo, para que a restrição não possa ser contornada pela interface.
6. Manter o registro local de acordos já efetivados vinculado à comprovação oficial existente, sem reabrir ou alterar acordos antigos.

## Detalhes técnicos
- Ajustar `TETO_IAGO`, a mensagem de limite e os filtros em `supabase/functions/_shared/limite-negociacao.ts`.
- Revisar os usos em `iago-opcoes.ts`, `iago-proposta-atendente.ts`, `iago-acordo-auto.ts`, `iago-recusa-desbloqueio.ts`, `iago-atendimento/index.ts`, `iago-atendimento/negociacao-condicao.ts`, `iago-atendimento/proposta-portal-handler.ts` e `iago-followup-tick/index.ts`.
- Manter o reconhecimento estrutural de propostas do portal até 18x somente para poder recusar com clareza as opções acima de 10x; nenhuma dessas opções poderá chegar ao fechamento financeiro.
- Reutilizar `useTetoUmeEquipe` e a configuração `ume_teto_parcelas_caixa`, acrescentando a regra por usuário sem criar tabela, cron, polling ou consulta periódica nova.
- Fazer a validação equivalente em `ume-acordo-api` para `simular` e `efetivar`, usando o usuário autenticado; `registrar` continuará exigindo a efetivação oficial comprovada.
- Atualizar as regras técnicas em `supabase/functions/AGENTS.md` e publicar `iago-atendimento`, `iago-followup-tick` e `ume-acordo-api`.

## Verificação
- Testar que uma negociação elegível do Iago apresenta somente 2x, 4x, 6x, 8x e 10x, sem 12x a 18x.
- Testar que 12x e 18x são recusados no plano e no fechamento do Iago antes de qualquer acesso financeiro, inclusive quando vierem de proposta antiga.
- Testar que o proprietário conserva até 18x no fluxo manual, enquanto outro atendente fica em 10x; um teto de equipe menor deve prevalecer para ambos.
- Testar a recusa no servidor de simulação/efetivação manual acima do teto do usuário.
- Atualizar e executar os testes Deno e Vitest relacionados, conferir a compilação e validar a calculadora manual no navegador.
- Não enviar mensagens reais nem fechar acordos de teste; a conferência do atendimento automático será feita pelos testes das regras e das mensagens geradas.
