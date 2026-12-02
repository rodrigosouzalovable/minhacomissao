# IAGO assume conversas sem atendente a partir das 17h

## O que muda
- Das **17h às 08h (horário de Brasília)**, toda conversa da caixa PADRÃO em que o cliente responder e que **não tenha atendente vinculado** recebe a etiqueta do IAGO, e ele responde.
- Inclui conversas de **novos acordos** (confirmação do portal, recuperação e campanhas) e qualquer outra conversa nova sem operador.
- Conversas que **já têm atendente humano** continuam com ele, mesmo à noite (incluindo o mesmo cliente em outro número nosso e quem atendeu manualmente).
- Acordos à vista que hoje vão direto para Rodrigo continuam indo para Rodrigo.
- Das 08h às 17h, tudo segue como hoje (rodízio normal).
- Domingo: segue a mesma regra de horário (IAGO atende o dia todo? — ver pergunta abaixo; padrão: das 17h às 08h também aos domingos).
- As regras do IAGO continuam: se ele não puder fechar (Novo Mundo, acordo já existente, recusa da UME), ele chama um humano com "Aguardando Humano", que verá a conversa ao começar o expediente.
- Caixas personalizadas (como as de parceiros) e a AQUECIMENTO não mudam.

## Detalhes técnicos
- Ponto de mudança: `meta-whatsapp-webhook/index.ts`, bloco de atribuição antes de `atribuir_atendente_conversa`. Após as checagens de atendente existente/herdado/manual, se `folder_id` for nulo (PADRÃO), hora BRT ≥17 ou <8 e `atendenteAcordoId` vazio, passa a etiqueta do IAGO como `p_etiqueta_preferida`.
- Função pura `deveIagoAssumirForaHorario(agoraBRT)` em `_shared/`, com teste Deno (16h59 não, 17h00 sim, 07h59 sim, 08h00 não).
- Sem novo cron, polling ou custo fixo; custo extra apenas das respostas de IA do IAGO nessas conversas noturnas (estimativa: proporcional ao volume de respostas após 17h).
- Registrar regra no AGENTS.md de funções.
