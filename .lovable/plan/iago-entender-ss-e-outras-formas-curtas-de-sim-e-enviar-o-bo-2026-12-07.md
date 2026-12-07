# IAGO entender "SS" (e outras formas curtas de "sim") e enviar o boleto à vista

## O que aconteceu
A cliente Geovana escolheu "à vista", o IAGO perguntou "Você consegue realizar o pagamento hoje?" e ela respondeu "Ss". O reconhecimento de "sim" do IAGO só aceita palavras como "sim", "consigo", "ok", "claro". "Ss" não está na lista, então a resposta ficou como indefinida e nada foi enviado.

## O que vai mudar
1. O IAGO passa a entender como "sim" as formas curtas e informais mais comuns: "ss", "s", "sim sim", "simm", "siim", "aham", "uhum", "blz", "beleza", "pode", "bora", "fechado", "certo", "isso", "com certeza", "vou sim", "consigo sim", "👍", "✅" e parecidas.
2. Também passa a entender "nn", "n", "não hoje" e parecidas como "não", para perguntar a data em vez de travar.
3. Quando a resposta continuar ambígua depois da escolha, o IAGO nunca fica calado: repete a pergunta de forma simples ("Só para confirmar: você consegue pagar hoje? Responda SIM ou NÃO").
4. Com o "sim" reconhecido, segue o fluxo normal já existente: fecha o acordo à vista pelo valor principal com vencimento hoje, envia o boleto/PIX na conversa e mantém a etiqueta do Rodrigo.
5. A conversa da Geovana é reprocessada agora para que ela receba o boleto/PIX à vista de R$ 369,03 hoje.

## Detalhes técnicos
- `supabase/functions/_shared/iago.ts`: ampliar `respostaPagamentoHoje` (afirmativos/negativos curtos, letras repetidas normalizadas, emojis) e reaproveitar o mesmo reconhecimento no `ehSim` de `iago-atendimento/index.ts` (linha ~1117).
- `iago-atendimento/index.ts`: quando há escolha e `pagamentoHoje` segue indefinido, enviar a re-pergunta SIM/NÃO em vez de sair sem resposta.
- Testes Deno novos para "Ss", "s", "simm", "aham", "👍" → sim; "nn", "hoje não" → não; "talvez" → indefinido.
- Publicar `iago-atendimento` e `iago-followup-tick`; reprocessar a conversa da Geovana pelo fluxo normal (sem custo novo, sem cron).
