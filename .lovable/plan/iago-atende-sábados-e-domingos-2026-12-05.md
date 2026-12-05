# IAGO atende sábados e domingos

## O que muda
- Sábado e domingo, o dia inteiro (00h às 23h59, horário de Brasília), o IAGO assume toda conversa da caixa PADRÃO em que o cliente mandar mensagem.
- Isso vale também para conversas que já têm a etiqueta de outro atendente, como a da Kesya (com a Thailinny): no fim de semana a etiqueta passa a ser a do IAGO e ele responde normalmente, inclusive no botão "Falar com atendente" ("Olá, tudo bem? Como posso ajudar?", seguido da proposta).
- Se alguém da equipe responder a conversa manualmente no fim de semana, o IAGO para de responder nela, para não falar junto com o atendente.
- De segunda a sexta nada muda: plantão das 17h às 08h, como hoje.
- Ficam como estão: a caixa AQUECIMENTO (resposta curta), as caixas personalizadas, os números dos parceiros e os pedidos escritos de falar com um humano, que continuam sendo transferidos.
- Acordos fechados pelo IAGO continuam ficando com a sua etiqueta.

## Detalhes técnicos
- `_shared/iago-plantao-noturno.ts`: nova `ehFimDeSemanaBRT()`; `deveIagoAssumirForaHorario()` passa a retornar true em sábado/domingo BRT; nova `deveIagoAssumirComVinculo()` (true só no fim de semana) para sobrepor a etiqueta humana existente.
- `meta-whatsapp-webhook` e `iago-atendimento`: no fim de semana, trocar a etiqueta de atendente por IAGO na entrada do cliente (PADRÃO apenas), salvo quando houver mensagem manual de humano nas últimas 12h da conversa.
- Pós-PIX de 2ª via noturna passa a valer também o dia todo no fim de semana.
- Testes em `iago-plantao-noturno.test.ts`: sábado 10h, domingo 15h, segunda 10h (fora), sexta 18h (dentro).
- Sem novo agendamento nem custo fixo; só mais respostas de IA nos fins de semana.
- Registrar regra no AGENTS.md e atualizar a memória do plantão.
