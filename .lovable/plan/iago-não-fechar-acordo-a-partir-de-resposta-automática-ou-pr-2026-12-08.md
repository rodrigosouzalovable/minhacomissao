# IAGO: não fechar acordo a partir de resposta automática ou propaganda

## O que aconteceu
O cliente "Vendedor Eleilton" respondeu com a mensagem automática da loja dele ("Casa do Celular... Parcelamento em até 18x"). O IAGO leu "em até 18x" como se o cliente tivesse escolhido 18x, formalizou o acordo Odres em 18x de R$126,98 e enviou o PIX.

## Correção
1. **Escolha só vale se for intenção clara do cliente.** Frases como "em até 18x", "parcelamento em até", "parcelamos", "aprovamos", "sem consulta", "entrada" não contam como escolha. Precisa ser algo como "18x", "quero 18x", "pode ser em 18 vezes", "fico com à vista".
2. **Mensagem automática nunca fecha acordo.** Se a mensagem do cliente for reconhecida como resposta automática/propaganda (horário de atendimento, "agradeço seu contato", "como posso ajudar", listas com ✅, saudação comercial longa), o IAGO ignora qualquer número/parcela nela e só segue o fluxo de identificação ("Consigo falar com o titular?"), como já faz hoje.
3. **Texto longo com várias informações** (mais de ~200 caracteres ou várias linhas) sem estar respondendo a uma pergunta do IAGO: em vez de fechar, o IAGO pergunta "Só para confirmar: deseja fechar em 18x de R$126,98?" e só formaliza após um "sim".
4. **Acordo deste cliente:** listar o acordo criado por engano (Ucelandio, Odres 18x) para você decidir; não vou cancelar sozinho, já que acordos nunca são desativados automaticamente.

## Testes
Casos novos: a mensagem do print (não pode virar escolha), "parcelamento em até 12x" (não), "18" após proposta (sim), "quero 18x" (sim), "à vista" (sim).

## Detalhes técnicos
- `_shared/iago.ts`: `detectarEscolha` rejeita padrões "até N x", "em até", "parcelamento em", e retorna vazio quando `ehRespostaAutomatica` é verdadeiro; reforçar `ehRespostaAutomatica` com marcadores comerciais.
- `iago-atendimento/index.ts`: quando `respostaAutomatica`, zerar `escolhaIA` e `escolha` antes de formalizar; texto longo fora de resposta → confirmação obrigatória.
- Instrução no prompt: nunca considerar ofertas/propagandas do próprio cliente como escolha.
- Testes Deno em `_shared/`; publicar `iago-atendimento` e `iago-followup-tick`. Sem custo novo.
