# IAGO envia PIX sozinho, Novo Mundo vai para humano e reaquecimento sai do Inbox

## O que foi encontrado

- Cliente MARCOS MARQUES SALES (UME, etiqueta RODRIGO): pediu o boleto às 08h23, antes da regra de ontem entrar no ar (por volta de 11h). Pela regra nova, o IAGO já atenderia esse pedido; mensagens antigas não são reprocessadas sozinhas.
- Cliente Naiara (etiqueta IAGO): a conversa não tem credor marcado e a mensagem da campanha não cita UME/Odres/Novo Mundo. Sem credor, o IAGO não entra no fluxo do PIX e a conversa fica parada. Pelo CPF, ela está na carteira (Odres Cred).
- Hoje há 7 pedidos de PIX/boleto sem resposta nas etiquetas RODRIGO e IAGO nas últimas 24h.
- Reaquecimento: nos últimos 3 dias a campanha mandou 1.336 mensagens (base cadastral Novo Mundo), 70 responderam e 41 estão como não lidas na Padrão. No total, cerca de 2.180 conversas de reaquecimento (Novo Mundo cadastral, cadastral, Google Maps e testes) estão pendentes.

## O que muda

1. IAGO descobre o credor sozinho antes de responder o pedido de PIX
   - Ordem: credor da conversa → credor das outras conversas do mesmo telefone (se for um só) → carteira pelo CPF (UME ou Odres) → base Novo Mundo pelo CPF → texto da campanha.
   - Se ficar em dúvida entre credores, não chuta: vai para humano (item 3).

2. UME ou Odres → IAGO envia o PIX
   - Mantém o diálogo já aprovado: pergunta se paga hoje; se não, pergunta o dia e envia o PIX dessa data.
   - Nas etiquetas IAGO e RODRIGO RIBEIRO DE SOUZA, o IAGO pode atender qualquer mensagem do cliente, não apenas pedidos de PIX/boleto. Mantém as proteções existentes, incluindo a pausa de 10 minutos depois de uma resposta de atendente.

3. Novo Mundo (ou credor indefinido) → humano
   - IAGO não emite boleto. Coloca a etiqueta de um atendente humano da caixa (rodízio da caixa, nunca o IAGO), a etiqueta NOVO MUNDO e a etiqueta Aguardando Humano.
   - Mantém a mensagem curta já usada para o cliente Novo Mundo e o aviso diário ao administrador.
   - Credor indefinido recebe só o atendente e Aguardando Humano, sem a etiqueta NOVO MUNDO.

4. Resgatar os pedidos parados de hoje
   - Uma única vez, reprocessar os pedidos de PIX/boleto sem resposta das últimas 24h nas etiquetas RODRIGO e IAGO (hoje 7), pelo mesmo caminho dos itens 1 a 3. Nenhum é reenviado se um atendente já respondeu.

5. Respostas do reaquecimento chegam como "não precisa de resposta"
   - Toda resposta a conversas da campanha de reaquecimento (base cadastral Novo Mundo, cadastral, Google Maps e números de teste) já entra marcada como "não precisa de resposta" e sem bolinha de não lida.
   - Continua valendo: "SAIR" bloqueia para sempre, o agradecimento único e o registro da resposta.
   - Uma vez, marcar as cerca de 2.180 conversas de reaquecimento hoje pendentes.
   - Se a conversa depois receber mensagem de um atendente, segue normal; o botão "Voltar a exigir resposta" continua funcionando.

## Fora do escopo

- Conversas de clientes reais de cobrança (UME/Odres/Novo Mundo) não são marcadas automaticamente.
- Regras de 17h, fim de semana, 0202 e acordos do IAGO não mudam.

## Detalhes técnicos

- `iago-atendimento/index.ts`: antes de `fluxoPix`, novo resolvedor puro `resolverCredorPix` (testável) usando `meta_whatsapp_contatos` por sufixo, `ume_carteira_clientes.carteira` via `CARTEIRA_IAGO`, `devedores` Novo Mundo ativos por CPF e `credorDasMensagensEnviadas`. Grava o credor achado em `contato.credor` só quando único.
- Ramo Novo Mundo: `atribuir_atendente_rodizio` (exclui o IAGO), upsert das etiquetas NOVO MUNDO (`7ae954f5…`) e Aguardando Humano; vale também quando a trava de etiqueta bloquearia a resposta. `iagoPodeResponder` passa a autorizar a etiqueta RODRIGO RIBEIRO DE SOUZA para atendimento completo, igual à etiqueta IAGO, sem depender de `fluxoPix`; preserva as demais travas.
- Resgate: chamar o modo "Resgate manual" já existente do `iago-atendimento` com as entradas listadas por consulta; sem nova rotina.
- Reaquecimento: no `meta-whatsapp-webhook`, quando `origem_aquecimento` ∈ {recuperacao_novo_mundo, recuperacao_cadastral, lead_google_maps, meta_teste} e a mensagem é de entrada, gravar `sla_dispensado_em = now()+5s` e `nao_lido = 0` (mesmo padrão do BLOQUEAR CONTATO; o gatilho `meta_contato_dispensa_zera_nao_lido` mantém zerado). Backlog via `run_sql` em lotes.
- Testes Deno para autorização de qualquer mensagem nas etiquetas Rodrigo/IAGO, bloqueio de outras etiquetas e pausa após resposta humana; testes para o resolvedor de credor (UME, Odres, Novo Mundo, ambíguo) e para a decisão de dispensa por origem.
- Custo Lovable Cloud: sem cron, polling ou função nova; 2 a 4 leituras indexadas a mais por pedido de PIX. Impacto desprezível. Sem custo Meta extra.
- Memórias `iago-pix-data-cliente.md`, `iago-atende-tudo-padrao.md` e `recuperacao-cadastral.md` + regra em `supabase/functions/AGENTS.md`.
