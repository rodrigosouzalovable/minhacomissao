# IAGO só responde conversas dele e sem operador nos últimos 10 min

## Problema confirmado
A resposta "Já estamos gerando seu boleto atualizado da Novo Mundo..." (e o boleto imediato da UME/Odres) roda **antes** das travas de etiqueta e de "humano nos últimos 10 min". Por isso sai para qualquer cliente, mesmo com atendente na conversa. Além disso, hoje na caixa PADRÃO o IAGO responde conversas etiquetadas com operadores.

## Nova regra (vale para tudo que o IAGO faz, em qualquer horário)
O IAGO só envia mensagem quando as duas condições forem verdadeiras:
1. A conversa tem a etiqueta do IAGO.
2. Nenhum operador escreveu manualmente nessa conversa nos últimos 10 minutos.

Se não atender, o IAGO fica calado. O aviso para você do boleto Novo Mundo continua (é só para você, não vai ao cliente).

Exceções mantidas: caixa AQUECIMENTO (resposta curta) e caixas de vendas (B2B), que não têm operadores.

## O que muda
- Mover a checagem de etiqueta + 10 minutos para o início do atendimento, antes do boleto Novo Mundo, do boleto imediato UME/Odres e de qualquer outra resposta.
- Remover o "atendimento total" da PADRÃO (responder conversa de operador) e o plantão que assume conversa de operador fora do horário.
- Follow-ups automáticos do IAGO (2h, 12h, 23h) seguem a mesma regra.
- Atualizar as memórias "IAGO atende toda a PADRÃO" e "IAGO plantão 17h–08h" para a nova regra.

## Detalhes técnicos
- `iago-atendimento/index.ts`: criar `podeIagoResponder(contato)` = `ehDoIago && !humanoRecente10min`; chamar logo após resolver o contato, antes da linha do boleto imediato (~192) e do bloco Novo Mundo (~267). No bloco Novo Mundo, sem permissão: só `notificarAdmin`, sem `enviarTexto`.
- Remover `atendimentoTotal`/`conversaDeFuncionario` baseados em `iagoAtendeEtiquetaFuncionario()`.
- `iago-followup-tick`: aplicar a mesma checagem antes de enviar.
- Teste puro em `src/test/` para a regra (etiqueta IAGO + sem humano 10 min → responde; qualquer outro caso → não).
- Atualizar `supabase/functions/AGENTS.md` e deploy das duas funções.
