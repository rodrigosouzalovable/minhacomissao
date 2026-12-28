# Proposta com parcelas mensais e opções pares

## Resultado esperado
Atualizar a proposta enviada manualmente pela Consulta UME e a proposta apresentada pelo IAGO para que ambas:
- informem, após a lista de parcelas, que as parcelas são mensais e não quinzenais, com o marcador visual solicitado;
- terminem com a pergunta “Qual opção fica melhor para você?” em negrito;
- apresentem somente quantidades pares, na sequência 2x, 4x, 6x, 8x, 10x, 12x, 14x, 16x e 18x, até o limite realmente disponível para o cliente;
- usem os valores oficiais já calculados, respeitando parcela mínima de R$ 100, teto da equipe e centavos da última parcela.

Quando o limite for 18x e todas as opções forem elegíveis, a mensagem terá as nove opções. Se o limite ou o valor mínimo reduzir a disponibilidade, a lista termina na maior quantidade par válida, sem inventar valores.

A nova instrução substitui a apresentação anterior do IAGO limitada a cinco opções e até 10x. O IAGO deverá aceitar e formalizar as opções pares que exibir, inclusive 12x a 18x, após as validações e a confirmação já existentes. Acordos já formalizados não serão alterados.

## Situação confirmada no código
- A mensagem manual é montada em `src/components/inbox/meta/ConsultaUmeDialog.tsx`; hoje ela não contém o esclarecimento mensal e a pergunta final não está em negrito. A prévia é também o texto copiado ou enviado na conversa.
- A calculadora permite modelos personalizados. O texto padrão e os modelos usam `src/lib/umePropostaModelo.ts`; portanto, alterar somente o texto padrão não cobriria todos os envios manuais.
- A tabela “Sem Juros + 10%” possui hoje apenas 1x, 2x, 4x, 8x, 10x, 12x e 18x em `ConsultaUmeDialog.tsx` e `supabase/functions/_shared/ume-desconto.ts`; faltam 6x, 14x e 16x para a sequência pedida.
- `supabase/functions/_shared/iago-opcoes.ts` calcula atualmente até cinco opções, e `TETO_IAGO` em `_shared/limite-negociacao.ts` está em 10. A proposta do IAGO e o fechamento financeiro repetem esse limite.
- Há bloqueios antigos de 10x também no atendimento, no follow-up e na proposta estruturada do portal. Eles precisam ser alinhados para que o IAGO não ofereça uma opção e depois a recuse.
- O resumo de confirmação já usa a expressão “parcelas mensais”, mas não existe uma resposta determinística específica para dúvidas ou objeções sobre mensal versus quinzenal; a resposta genérica depende do modelo.
- O limite das campanhas é tratado separadamente por `tetoCampanha` e pelas ofertas de campanha. Essa regra não será alterada.

## Alterações
### 1. Unificar a lista de opções pares e o limite do IAGO
- Criar uma regra única para gerar as quantidades pares até o teto aplicável, sem a redução para cinco alternativas.
- Fazer `opcoesNegociacaoIago` percorrer 2x, 4x, 6x e assim por diante até 18x, usando `planoAcordoIago` para obter os mesmos valores e centavos do fechamento.
- Atualizar o teto e as validações do IAGO para 18x, mantendo parcela mínima, data da primeira parcela, confirmação atual, validação oficial e proteção contra operações duplicadas.
- Separar o bloqueio de propostas acima do teto do IAGO do bloqueio de campanhas acima de 10x. Atualizar as mensagens de limite do atendimento, do follow-up e do handler do portal para não continuarem dizendo que o IAGO só negocia até 10x.
- Preservar propostas antigas já enviadas como histórico; não reescrever mensagens nem alterar acordos existentes. Novas propostas e novas escolhas seguirão a regra atual.

### 2. Aplicar a nova mensagem no envio manual
- Completar a tabela “Sem Juros + 10%” com 6x, 14x e 16x usando a mesma base e o mesmo arredondamento da tabela oficial, no frontend e na função compartilhada.
- Fazer a mensagem padrão exibir apenas as quantidades pares elegíveis, inserir o esclarecimento de parcelas mensais e colocar a pergunta final em negrito.
- Aplicar a mesma lista e o esclarecimento aos modelos personalizados na geração da prévia, sem apagar o texto que o usuário personalizou. Evitar duplicar o esclarecimento quando ele já estiver presente.
- Manter a possibilidade de editar a prévia antes de copiar ou enviar. Não enviar nenhuma mensagem automaticamente pela calculadora.
- Não alterar a grade de cálculo nem as opções de lançamento do acordo fora do necessário para a mensagem; não mudar descontos, responsável, comissões ou permissões.

### 3. Aplicar a mesma mensagem no IAGO
- Atualizar `textoPropostaAtendente` para usar a mesma sequência de opções, o esclarecimento mensal e a pergunta final em negrito, preservando a assinatura e as proteções de identidade.
- Garantir que a proposta calculada, a proposta anterior válida e a escolha do cliente usem a mesma lista autorizada, sem a IA criar valores ou quantidades.
- Fazer a escolha de 12x, 14x, 16x ou 18x seguir o fluxo normal de data, resumo, confirmação e formalização, sem transferência apenas por ultrapassar 10x.

### 4. Responder dúvidas e objeções sobre periodicidade
- Adicionar uma detecção local para perguntas e objeções como “é quinzenal?”, “pago de 15 em 15 dias?”, “é mensal?”, “não consigo pagar quinzenal” e variações equivalentes, restrita ao atendimento de negociação UME/Odres.
- Responder diretamente que as parcelas são mensais, não quinzenais, explicando que há uma parcela por mês. Não tratar essa pergunta como aceite, escolha de quantidade ou data.
- Manter a etapa, a opção e a data já informadas; não repetir a proposta inteira nem encaminhar para humano somente por essa dúvida. Se houver uma etapa pendente, retomá-la depois da resposta sem reiniciar a negociação.
- Reforçar a mesma instrução no prompt do IAGO para os caminhos que ainda passarem pela IA. Não aplicar a regra a vendas, aquecimento ou Novo Mundo.

## Fora do escopo
- Não alterar campanhas, templates de campanha, limites de disparo, horários ou o teto de 10x das campanhas.
- Não alterar o portal público, acordos já formalizados, pagamentos, descontos ou regras de emissão de PIX/boleto.
- Não criar agendamento, polling, canal Realtime ou rotina nova. O atendimento continua usando os gatilhos existentes e a resposta local pode reduzir chamadas à IA.

## Detalhes técnicos
- Manual: `src/components/inbox/meta/ConsultaUmeDialog.tsx`, `src/lib/umePropostaModelo.ts` e, se necessário para a seleção de opções, `ConfigurarModeloUmeDialog.tsx`.
- Cálculo compartilhado: `supabase/functions/_shared/ume-desconto.ts`.
- IAGO: `supabase/functions/_shared/iago-opcoes.ts`, `_shared/iago-proposta-atendente.ts`, `_shared/limite-negociacao.ts`, `_shared/iago-acordo-auto.ts`, `iago-atendimento/negociacao-condicao.ts`, `iago-atendimento/index.ts`, `iago-atendimento/proposta-portal-handler.ts` e `iago-followup-tick/index.ts`, somente nos pontos ligados ao teto do IAGO.
- A resposta de periodicidade deve ser uma função pura testável, com o envio e a preservação de estado integrados ao fluxo existente.
- Não há necessidade de migração ou alteração de tabelas.

## Testes e verificação
- Atualizar os testes de opções do IAGO para exigir 2x, 4x, 6x, 8x, 10x, 12x, 14x, 16x e 18x quando todas forem elegíveis; testar teto menor, parcela mínima, valores inválidos e ausência de duplicatas.
- Testar que 18x é aceito pelo plano do IAGO e que quantidades acima do teto continuam recusadas antes de qualquer chamada financeira; não criar acordo real nos testes.
- Atualizar o teste da mensagem do IAGO para a nova redação, a pergunta em negrito e a lista completa; testar proposta sem parcelamento e conservação dos centavos.
- Adicionar testes da mensagem manual e dos modelos personalizados: lista somente par, opções 6x/14x/16x, esclarecimento sem duplicação e prévia igual ao texto enviado.
- Testar dúvidas mensais/quinzenais, objeções com negação e mensagens que não devem ativar a resposta; confirmar que a dúvida não vira aceite nem apaga escolha/data.
- Executar os testes envolvidos, a compilação e a revisão. Conferir a prévia manual no navegador com dados controlados, sem enviar mensagem nem formalizar acordo real; publicar somente as funções alteradas após os testes.
