# Avisos no WhatsApp do admin: só acompanhamento diário e USA B2B

## O que muda
Seu WhatsApp passa a receber apenas:
- **Acompanhamento diário** — as atualizações parciais do dia e o fechamento das 19h30.
- **Caixa USA B2B** — avisos de lead interessado vindos da campanha dos EUA.

Todos os outros avisos ficam desligados por enquanto. Entre eles estão: qualidade e recuperação de números Meta, campanhas concluídas, instâncias recolocadas ou cortadas, acordo pelo portal, ponto, cotação, quebras, cobrança da Meta, aquecimento, templates e resultado diário das campanhas.

Nada é apagado. As rotinas continuam funcionando normalmente; só deixam de mandar mensagem para você. Para religar qualquer aviso, basta pedir.

## Horários
Hoje, as atualizações do acompanhamento saem às 10h, 13h e 17h, e o fechamento às 19h30, de segunda a sexta. Você mencionou 13h30. Ajusto esse horário conforme a sua resposta à pergunta enviada.

## Detalhes técnicos
- Uso a lista de tipos permitidos que já existe na configuração dos avisos do admin, aplicada no processador da fila. Não é preciso mudar código das rotinas.
- Tipos permitidos: `relatorio_acionamentos_hora`, `relatorio_acionamentos_dia`, `relatorio_acionamentos_falha` (aviso de falha do próprio acompanhamento) e `usa_b2b_interesse`.
- A alteração é feita no registro da configuração, e não por migração. A lista de bloqueados atual continua valendo.
- Se o horário mudar para 13h30, altero o agendamento `relatorio-acionamentos-hora`. Isso não aumenta o custo, porque o número de execuções continua o mesmo.
- O fato de o admin só receber esses avisos fica registrado na memória do projeto.
