# Religar o aviso "Novo acordo fechado pelo portal"

## O que muda
Seu WhatsApp volta a receber o aviso "Novo acordo fechado pelo portal!" sempre que um cliente fecha um acordo sozinho pelo portal. O conteúdo continua o mesmo: cliente, CPF, telefone, credor, negociação, principal, 1º vencimento, atraso, PIX/boleto e confirmação.

Continuam ligados o acompanhamento diário (10h, 13h, 17h e 19h30) e os avisos da caixa USA B2B. Os demais avisos seguem desligados.

## Detalhes técnicos
- Acrescento `portal_acordo_emitido` à lista de tipos permitidos da configuração dos avisos do admin, alterando só esse registro. Não muda código.
- Atualizo na memória do projeto a lista de avisos ligados.
