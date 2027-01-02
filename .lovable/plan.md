# Alteração de data pelo Iago

## Objetivo
Ao receber o botão **ALTERAR DATA** no lembrete de parcela UME/Odres, o Iago pergunta a data desejada sem anunciar seu limite interno. Ele só pode aceitar até **cinco dias corridos após a data do pedido**, considerando o horário de Brasília.

Exemplo: pedido em **02/01/2027** permite vencimento até **07/01/2027**, inclusive. Fins de semana e feriados entram na contagem.

## Ajustes
1. Substituir o prazo atual de sete dias por cinco dias nesse atendimento de alteração de parcela existente.
2. Guardar a data do pedido ao iniciar a solicitação. Respostas em dias seguintes não renovam o prazo. Para solicitações já em andamento, recuperar o pedido original do histórico; se não for possível confirmar a data, pedir nova confirmação sem emitir com prazo presumido.
3. Remover a data máxima e a quantidade de dias de todas as respostas desse fluxo:
   - Ao clicar: **“Claro! Qual a melhor data para o pagamento?”**
   - Sem uma data reconhecível: **“Me informe a data desejada para o pagamento, por favor.”**
   - Com uma data fora do período: **“Não consigo alterar para essa data. Você consegue escolher uma data mais próxima?”**
4. Aceitar somente uma data válida, não passada e dentro do limite original. Sem data válida, não emitir nem alterar o vencimento. Conferir também o vencimento retornado pela emissão antes de enviar e gravar, sem aceitar uma data além do permitido.
5. Preservar a emissão do boleto/PIX para datas permitidas, as proteções financeiras e o encaminhamento em caso de falha. Não alterar o prazo da primeira parcela de novos acordos, os limites de parcelas ou a alteração manual pelo proprietário.

## Detalhes técnicos
- O atendimento identificado está no bloco de repescagem de `supabase/functions/iago-atendimento/index.ts`. Ele atualmente calcula `hoje + 7` em cada entrada e informa o limite nas três respostas de data.
- Centralizar o cálculo e a validação desse fluxo em uma função pura testável, com a data do pedido persistida no contexto existente da conversa. Não criar tabela, rotina agendada, consulta periódica ou novo serviço.
- Ajustar somente as respostas e as validações desse fluxo, sem reescrever as demais negociações.

## Verificação e entrega
- Testar pedido em 02/01: aceitar 07/01 e recusar 08/01 e 09/01.
- Testar resposta em 03/01 mantendo o máximo de 07/01, virada de mês/ano, fins de semana, data passada e data inexistente.
- Testar que a emissão não acontece com uma data rejeitada e que um vencimento retornado fora do prazo não é enviado ou salvo como válido.
- Conferir que as respostas não revelam o limite e que a primeira parcela de novos acordos mantém suas regras.
- Executar os testes do atendimento, conferir a compilação e publicar a função atualizada após aprovação. Validar sem disparar mensagens ou alterar acordos reais apenas para teste.
