# Fora do horário, respostas novas vão para o IAGO

## O que aconteceu com o Wanderson
Ele respondeu às 02h27 tocando "Falar com atendente". O sistema viu que o mesmo cliente tem outra conversa, em outro número nosso, etiquetada com a Thailinny desde 28/11. Por isso copiou a etiqueta dela para a conversa nova. Essa "herança" está acima do plantão do IAGO, então o IAGO não assumiu.

## O que muda
Das 17h às 08h, na caixa PADRÃO, quando o cliente responde numa conversa que ainda não tem atendente:
- a conversa recebe a etiqueta do IAGO, mesmo se o cliente tiver outra conversa com um operador em outro número;
- o IAGO responde normalmente (no botão "Falar com atendente", pergunta "Olá, tudo bem? Como posso ajudar?" e segue com a proposta).

Continua igual: uma conversa que já tem atendente na própria conversa mantém essa pessoa; o horário comercial (08h às 17h) segue as regras atuais, inclusive a herança entre números; caixas personalizadas e AQUECIMENTO não mudam.

A conversa do Wanderson passa agora para a etiqueta do IAGO, e o IAGO responde a ela.

## Detalhes técnicos
- `supabase/functions/meta-whatsapp-webhook/index.ts`: mover a verificação do plantão (`deveIagoAssumirForaHorario`, pasta PADRÃO) para antes da herança "mesmo cliente em outro número" e pular a herança quando o plantão estiver ativo. A correspondência com o remetente que atendeu manualmente nesta mesma conversa continua valendo.
- Teste Deno para a ordem de prioridade (função pura em `_shared/iago-plantao-noturno.ts`).
- Corrigir o contato `d2b70d3b…`: trocar a etiqueta de atendente para o IAGO e acionar `iago-atendimento` para a entrada pendente.
- Deploy de `meta-whatsapp-webhook`; atualizar a memória do plantão IAGO.
