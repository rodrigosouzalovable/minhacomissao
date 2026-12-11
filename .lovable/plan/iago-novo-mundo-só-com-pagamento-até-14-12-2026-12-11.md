# IAGO: Novo Mundo só com pagamento até 14/12

## O que muda para o cliente
- Em toda conversa de cliente Novo Mundo, o IAGO passa a dizer que o boleto/pagamento vence no máximo em **segunda-feira, 14/12**, último dia do desconto.
- Se o cliente pedir para pagar depois (dia 15, 20, "mês que vem", "depois do Natal", parcelado com vencimentos futuros), o IAGO responde que não é possível: a condição só vale até 14/12 e não conseguimos manter esse valor depois.
- A resposta automática "já estamos gerando seu boleto" ganha a frase "com vencimento até segunda-feira, 14/12".
- Depois de 14/12, o IAGO não oferece mais boleto nem proposta da Novo Mundo; só registra e avisa você (o aviso ao admin continua).
- UME e Odres não mudam.

## Detalhes técnicos
- `iago-atendimento/index.ts`: quando o credor da conversa for Novo Mundo, injetar no prompt uma regra fixa com a data-limite (constante `NOVO_MUNDO_DATA_LIMITE = '2026-12-14'` em `_shared/novo-mundo-3144.ts` ou arquivo próprio), proibindo oferecer vencimento, parcela ou boleto após essa data.
- Trava de saída: antes de enviar resposta gerada pela IA para Novo Mundo, uma função pura `respostaNovoMundoViolaPrazo(texto, hoje)` detecta datas posteriores a 14/12 ou parcelamento com vencimentos futuros; se detectar, troca pela resposta padrão de prazo.
- Texto da resposta automática de boleto (linha ~280) inclui o prazo; após o prazo, troca por mensagem neutra sem prometer boleto.
- Teste em `src/test/` com: "pagar dia 20/12" bloqueado, "14/12" permitido, "parcelar em 3x" bloqueado, data passada à data-limite bloqueada.
- Deploy de `iago-atendimento`; regra no AGENTS.md.
