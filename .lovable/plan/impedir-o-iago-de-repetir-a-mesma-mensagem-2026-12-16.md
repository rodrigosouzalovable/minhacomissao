# Impedir o IAGO de repetir a mesma mensagem

## O que aconteceu na conversa da imagem (Victor, Odres Cred, hoje 19h09–19h24)

Conferi a conversa no sistema. O IAGO enviou a mesma frase várias vezes:

- "Em qual data você consegue pagar a primeira parcela?..." — 2 vezes
- "Você escolheu 18x... Confirma essas condições...?" — 4 vezes seguidas

Nas últimas 24 horas, cinco conversas tiveram repetição desse tipo (até 5 vezes a mesma frase).

Causas confirmadas:

1. Depois que uma opção de parcelas fica registrada, o IAGO deixa de conversar e passa a responder só com frases prontas sobre data e confirmação, qualquer que seja a mensagem do cliente. Por isso ele ignorou as perguntas "não teria opção com parcela menor?" e "desbloqueia em quanto tempo?".
2. Ele só aceitava a confirmação se o cliente escrevesse exatamente "Sim", "Confirmo" ou "Ok". "Sim eu confirmo e desbloqueio em quanto tempo" e "Sim confirmado" não foram reconhecidos, e ele pediu a confirmação de novo.
3. O aviso automático "Cliente permitiu ligações" foi tratado como se fosse uma mensagem do cliente e gerou mais uma repetição.
4. O pedido "quero ver as opções, o máximo de parcelas com valor mínimo" foi entendido como escolha fechada de 18x. O cliente não recebeu a proposta com os valores e já foi perguntado sobre a data.
5. Não existe hoje nenhuma barreira que impeça o envio de um texto igual ao que já foi enviado.

## O que vai mudar

1. Barreira geral contra repetição
   - Antes de qualquer envio, o IAGO compara o texto com o que ele já mandou na mesma conversa. Texto igual ou praticamente igual não sai de novo.
   - Vale para todas as respostas dele: negociação, PIX, saudação, retomadas automáticas e plantão.
   - Se a única resposta disponível for uma repetição, ele tenta responder de outra forma ao que o cliente escreveu. Se não tiver o que dizer com segurança, fica em silêncio e marca Aguardando Humano.

2. Conversa natural durante a negociação
   - As frases prontas de data e confirmação só serão usadas quando o cliente estiver de fato falando de data ou confirmando.
   - Se o cliente fizer uma pergunta, reclamar ou pedir outra condição, o IAGO responde ao que foi dito (valor da parcela, limite de 18x, prazo de desbloqueio, outras opções) e depois retoma o ponto pendente uma única vez, com outras palavras.
   - As condições pendentes (parcelas e data) ficam guardadas enquanto ele responde à dúvida.

3. Confirmação entendida em linguagem comum
   - "Sim confirmado", "Sim eu confirmo", "confirmado", "pode fechar sim", "isso mesmo" passam a valer como confirmação, mesmo junto com uma pergunta.
   - Nesse caso ele fecha o acordo, envia o PIX e responde à pergunta que veio junto.
   - Frases com negação ou condição ("sim, mas...", "só se...") não fecham acordo.

4. Pedido de opções não é escolha
   - "Quero ver as opções", "máximo de parcelas", "menor parcela" fazem o IAGO apresentar a proposta com os valores. Só depois de o cliente escolher uma opção ele pergunta a data.

5. Avisos automáticos do WhatsApp
   - "Cliente permitiu ligações" e avisos semelhantes não recebem resposta.

## O que não muda

- Entrada em até 10 dias corridos, confirmação do cliente antes de fechar, identidade confirmada antes de dívida ou PIX.
- Silêncio e Aguardando Humano em caso de dúvida.
- Pausa de 10 minutos após resposta de atendente e plantão das 17h às 08h.
- Novo Mundo e parceiros.
- Nenhuma rotina nova e nenhum custo adicional de Cloud: a comparação usa as mensagens que o IAGO já carrega em cada atendimento.

## Conferência

- Testes automáticos reproduzindo a conversa do Victor do começo ao fim: nenhuma frase pode se repetir e o acordo fecha no primeiro "Sim eu confirmo".
- Testes para: pergunta no meio da negociação, confirmação com pergunta junto, aviso de ligação, pedido de opções e tentativa de reenvio do mesmo texto.
- Verificação na função publicada sem enviar mensagens reais nem criar acordo ou PIX.
- As cinco conversas de hoje com repetição serão conferidas; não enviarei nada nelas, e o acordo já fechado do Victor não será alterado.

## Detalhes técnicos

- `supabase/functions/iago-atendimento/index.ts`: o bloco `negociarComTrava` substitui `mensagens` pela frase de `decidirNegociacaoData` em todo turno em que existe `escolha` (inclusive `escolhaAnterior`). Passará a substituir apenas quando o turno trouxer data, aceite ou recusa; nos demais casos mantém a resposta da conversa e preserva `entrada_pendente`.
- `negociacao-data.ts`: `aceite` deixa de ser ancorado em frase exata; nova função pura para classificar o turno (data, aceite, recusa, outro assunto).
- Novo módulo `_shared/iago-anti-repeticao.ts`: normaliza o texto e compara com as saídas `origem_envio='iago'` do histórico já carregado; aplicado no ponto de envio do `iago-atendimento` (laço de `mensagens` e chamadas diretas de `enviarTexto`) e no `iago-followup-tick`.
- Escolha vinda só do modelo (`escolhaIA`), sem número de parcelas ou "à vista" no texto do cliente, não ativa a etapa de data; a proposta é apresentada primeiro.
- Entradas de evento do sistema (permissão de ligação) encerram o processamento antes da reserva.
- Testes Deno ao lado dos existentes (`negociacao-data_test.ts`, novo `iago-anti-repeticao_test.ts`); regra registrada em `_shared/AGENTS.md` e na memória do IAGO.
