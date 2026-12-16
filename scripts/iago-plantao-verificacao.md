# Verificação do plantão — 16/12/2026

Regra: novas respostas na PADRÃO das 17h às 08h BRT recebem atendimento do IAGO mesmo com outro atendente; respostas humanas recentes, negociações finalizadas e encaminhamentos humanos reais continuam protegidos.

## Caminhos lidos e resultado
- Inbox Meta (src/pages/InboxMeta.tsx): exibe as etiquetas e mensagens persistidas; não decide o plantão. Conferido no navegador com Ronaldo e com a mensagem entregue de David.
- Inbox UAZAPI (src/pages/WhatsAppInbox.tsx): não decide o plantão da PADRÃO. Não alterado.
- Recebimento Meta (meta-whatsapp-webhook): prioridade do plantão antes de manter etiqueta, lembrete e herança; corrigido e publicado.
- Atendimento IAGO (iago-atendimento): autorização de plantão confirmada pelo servidor, preservação de saída humana e botão sem transferência por interpretação de IA; corrigido e publicado.
- Autorização compartilhada (iago-pode-responder): aceita tomada confirmada, preserva pausa humana de dez minutos; testado.
- Atribuição PostgreSQL (atribuir_atendente_conversa): preserva etiqueta existente, portanto não serve para tomar plantão. Mantida para rodízio normal e transferências reais.
- Nova atribuição interna (iago_assumir_plantao_padrao): troca atômica com validação de caixa, proprietário, elegibilidade, pausas e boletos humanos; mantém atendente original para devolução. Testada em PostgreSQL isolado com o SQL exato da última migração.
- Espelho UAZAPI (espelho-inbox-meta / whatsapp-chatbot): aplicava IAGO só sem outro atendente; passou a usar a mesma tomada de plantão. Desativação explícita do IAGO continua respeitada. Publicado, tipos conferidos; não houve ligação ou envio de teste UAZAPI.
- Recebimento de status UAZAPI (uazapi-webhook): não decide o plantão; não alterado.
- Retomadas e rede de segurança (iago-followup-tick / iago-varredura): seguem para o mesmo atendimento e autorização; transferências reais protegidas. Horário e cadência mantidos, função publicada.
- Devolução matinal (iago-plantao-devolver): já usa o registro do atendente original e a janela por caixa; configuração PADRÃO confirmada 17h–08h. Não mudou; execução às 08h05 não foi antecipada para teste.
- PIX e acordo (pix-data / negociacao-data): preservados; testes de datas e confirmação passaram.

## Recuperação limitada
- Ronaldo, Vanda, Cristiano e Elizangela: respostas manuais de Rodrigo registradas entre 18h03 e 18h06; não reenviadas.
- Wesley: tentativa recusada por proteção de negociação finalizada por humano; nenhum envio.
- David: clique antigo comprovado, sem saída posterior nem mensagem IAGO; entrada liberada de forma condicional e processada. Primeira tentativa ainda transferiu pelo modelo; corrigido com acolhimento determinístico sem oferta financeira, segunda tentativa enviou uma mensagem. Estado conversando, sem escalada, etiqueta IAGO e status entregue confirmados; indicação antiga Aguardando Humano removida somente desse atendimento recuperado.
- Históricos, campanhas, pagamentos e acordos concluídos não alterados.

## Checks
66 testes Vitest + 62 Deno passaram. Deno check passou para as quatro funções alteradas. Compilação automática final OK. Inbox real conferiu mensagem e etiqueta do IAGO; proteção publicada de entrada já atendida retornou HTTP 200 sem envio.

Nenhum novo agendamento, canal de atualização, polling ou aumento de instância. A ampliação do atendimento e a recuperação limitada foram autorizadas na aprovação do plano com alerta de custo.
