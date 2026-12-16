# IAGO interpreta a data do PIX usando todas as respostas do cliente

## Resultado esperado
- Antes de emitir ou perguntar a data, o IAGO considerará em conjunto as mensagens consecutivas enviadas pelo cliente no turno atual, e não apenas o último texto ou botão.
- No caso do print, em **16/12/2026, quarta-feira**, a sequência **“Bom dia vou o pagamento sexta feira” → “QUERO O BOLETO”** será entendida como pedido de PIX para **18/12/2026, sexta-feira**.
- Como a data já estará clara, o IAGO não repetirá “Você consegue realizar o pagamento hoje?”: emitirá pela API da UME para 18/12 e enviará o PIX atualizado na conversa.
- Se não houver data clara, o diálogo atual continua: pergunta se consegue pagar hoje e, se não conseguir, pergunta qual dia.

## Interpretação da conversa
- Reunir somente as mensagens consecutivas do cliente desde a última mensagem enviada pela empresa, com limite pequeno de histórico; se não houver mensagem da empresa, limitar o contexto às últimas 24 horas.
- Usar esse conjunto para identificar o pedido de PIX/boleto e a data desejada, inclusive quando intenção e data chegam em mensagens separadas ou em ordem invertida.
- Quando houver mais de uma data no turno, prevalecerá a indicação explícita mais recente do cliente. Por exemplo, “sexta” seguido de “melhor segunda” resulta em segunda-feira.
- Não reutilizar datas de conversas antigas, anteriores à última resposta da empresa, nem transformar o botão “QUERO O BOLETO” isolado em confirmação de pagamento hoje.
- Manter a interpretação de hoje, amanhã, depois de amanhã, dias da semana, “dia 20” e datas numéricas, sempre calculada no horário de São Paulo. Datas inválidas ou já passadas continuam exigindo esclarecimento.
- O histórico completo que já é enviado ao atendimento geral do IAGO permanece intacto; a correção atinge o fluxo determinístico de PIX, que hoje decide antes de carregar esse histórico.

## Segurança do fluxo financeiro
- Manter a emissão automática restrita a UME e Odres Cred. Novo Mundo e credor indefinido continuam encaminhados conforme as regras atuais.
- Preservar etiquetas autorizadas, pausa após atendimento humano, opt-out, proteção de CPF, limite diário, deduplicação e reserva de emissão.
- Continuar conferindo o vencimento devolvido pela API, o valor e a existência do PIX antes do envio. Se a API devolver outra data ou falhar, não fingir sucesso nem repetir automaticamente a operação financeira.
- Não reprocessar a conversa do print nem criar uma cobrança real durante os testes sem um pedido específico para isso.

## Detalhes técnicos
- Em `supabase/functions/iago-atendimento/index.ts`, carregar um histórico recente e limitado quando houver pedido de PIX ou diálogo de data em andamento, antes de calcular `fluxoPix` e chamar `decidirPixData`.
- Em `supabase/functions/iago-atendimento/pix-data.ts`, adicionar uma rotina pura que organize as entradas do turno, una a intenção de pagamento e selecione a data explícita mais recente sem deixar uma negativa antiga anular uma data posterior.
- Manter `dataPix` como cálculo determinístico em relação a `hojeSP()`; não depender de o modelo de IA adivinhar o dia da semana.
- Reutilizar as proteções e a emissão já existentes, sem alterar tabelas, RPCs, agendamentos, telas ou o atendimento de outras carteiras.

## Impacto e custo
- Nenhuma chamada adicional de IA, nenhum agendamento e nenhuma consulta periódica.
- Haverá uma leitura adicional pequena e indexada, somente nos atendimentos que entrarem no fluxo de PIX, limitada a poucas mensagens recentes. O impacto esperado é pontual e baixo; a aprovação deste plano autoriza essa leitura adicional.

## Verificação
- Adicionar testes para o caso exato do print: quarta-feira 16/12 + “vou o pagamento sexta feira” + “QUERO O BOLETO” = emissão para sexta-feira 18/12, sem nova pergunta.
- Testar pedido e data em ordens diferentes, três ou mais respostas consecutivas, correção da data pelo cliente, “hoje não, sexta”, virada de mês/ano e data inválida ou passada.
- Testar que mensagens antigas fora do turno não influenciam a emissão e que o botão sozinho continua exigindo confirmação da data.
- Manter os testes atuais de credor, etiquetas, opt-out, falha da API, valor divergente e ausência de repetição financeira.
- Executar os testes Deno e Vitest relacionados, conferir o build e publicar somente a função `iago-atendimento`.
- Atualizar a memória da regra de data do PIX para registrar que mensagens consecutivas do mesmo turno devem ser interpretadas em conjunto.
