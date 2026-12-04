# Correção: botão "Falar com atendente" no IAGO

## O que acontece hoje
Quando o cliente toca em "FALAR COM ATENDENTE", o IAGO não transfere, mas manda a mensagem do texto para a IA. Como o texto do botão não traz nenhuma pergunta, a IA trata como dúvida que não sabe responder e envia "Não quero te passar uma informação incorreta. Vou chamar uma pessoa da nossa equipe...", deixando o cliente sem proposta.

## Como vai ficar
1. Cliente toca em "Falar com atendente" → o IAGO responde exatamente: "Olá, tudo bem? Como posso ajudar?"
2. Nada de transferência, etiqueta "Aguardando humano" ou aviso ao admin nesse momento.
3. Quando o cliente responder, o IAGO segue a negociação normal e apresenta a proposta com as mesmas opções da mensagem enviada (à vista e parcelas que constam no template).
4. Se o cliente tocar no botão de novo na mesma conversa, a saudação não se repete; segue o atendimento normal.
5. Pedidos escritos de atendimento humano ("quero falar com uma pessoa") continuam transferindo como hoje. Caixa AQUECIMENTO e caixas personalizadas não mudam.

## Detalhes técnicos
- `supabase/functions/iago-atendimento/index.ts`, logo após a detecção `botaoFalarAtendente` (linha ~600): na caixa PADRÃO, se `contexto.saudacao_botao_atendente` não estiver marcado, enviar a saudação fixa via `enviarTexto`, atualizar `iago_conversa_estado` (etapa `conversando`, `aguardando_humano:false`, registrar `msgs_ia`, `ultimo_envio_ia`, marcar `saudacao_botao_atendente:true`), `finalizarEntrada()` e retornar.
- Na resposta seguinte, a mensagem do template já está no histórico; reforçar no prompt que, após essa saudação, o IAGO deve usar as opções da última oferta enviada e não escalar por dúvida só por falta de pergunta explícita.
- Teste Deno pequeno para o detector do botão/saudação única; deploy de `iago-atendimento`; registrar a regra em `supabase/functions/AGENTS.md`.
- Sem custo novo: apenas uma mensagem gratuita dentro da janela de 24h.
