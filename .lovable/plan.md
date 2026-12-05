# Confirmações ODRES do fim de semana só pelo 0202

## O que muda
- Acordos ODRES fechados pelo portal no sábado ou domingo (horário de Brasília): a confirmação (as duas mensagens, confirmação e PIX copia e cola) sai sempre pelo número 62 98181-0202, para 100% dos clientes.
- Se o 0202 estiver desconectado ou falhar, a confirmação NÃO vai por outro número; o aviso do acordo que chega ao admin mostra que a confirmação não foi enviada, para mandar manualmente.
- De segunda a sexta segue como hoje: metade pelo 0202 e metade pela Meta, com a Meta como reserva.
- UME e Novo Mundo não mudam.

## Detalhes técnicos
- `_shared/odres-0202.ts`: adicionar `ehFimDeSemanaBRT(data)` (sáb/dom em America/Sao_Paulo) e usar em `usaOdres0202(cpf, agora)`, que passa a retornar true no fim de semana.
- `portal-efetivar-acordo/index.ts`: no fim de semana, pular o `enviarConfirmacaoPortal` (Meta) quando o 0202 falhar; o aviso do admin já mostra "Confirmação NÃO enviada (motivo)".
- Testes Deno: sábado e domingo → sempre 0202; dia de semana → divisão por CPF de antes; virada de dia em BRT (ex.: sexta 23h BRT = sábado UTC continua sexta).
- Deploy de `portal-efetivar-acordo`; registrar a regra na memória e no AGENTS.md.
