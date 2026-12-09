# Número principal provisório no lugar do 3144

## Número escolhido
O mais antigo da BM **Facebook Edna**: **SOUZA (62) 8269-0775**, cadastrado em 17/08/2026, conectado, qualidade GREEN, limite de 100 mil/dia. Ele já tem aprovados os modelos de lembrete, reagendamento, confirmação de acordo pelo portal e formalização de acordo.

Hoje o 3144 está **banido** na Meta.

## O que muda
1. **Portal meusacordos.com.br**: o WhatsApp e o telefone exibidos passam de (62) 98218-3144 para **(62) 8269-0775**, incluindo o botão de boleto que leva ao WhatsApp. O portal da Odres Cred e o subdomínio do Luiz Carlos ficam como estão.
2. **Lembretes de amanhã**: os lembretes automáticos (parcela de hoje e de amanhã) e a confirmação de acordo feito no portal saem pelo 0775. Se ele falhar, os outros números GREEN continuam como reserva, como hoje.
3. **Proteção do número**: o 0775 passa a receber o mesmo tratamento do 3144. Ele fica só para lembretes e confirmações e sai das campanhas automáticas (carteira SFTP, lotes extras, B2B, USA, Limpa Nome), para não perder a qualidade.
4. **Volta do 3144**: tudo fica configurado em um único lugar. Quando você recuperar o 3144, é só me avisar e eu troco de volta.

## O que não muda
- Os avisos ao admin continuam pela 9590, com a reserva atual.
- Os números da BM Rodrigo Ribeiro (FB Ávatos) que estiverem banidos já ficam fora dos envios pela checagem de saúde. Não vou mexer neles.

## Detalhes técnicos
- `src/lib/contatoPorDominio.ts` (CONTATO_PADRAO) e `src/lib/credorConfig.ts` (grupoaltum/novomundo): 5562982690775 / (62) 8269-0775. `src/pages/RedirectBoleto.tsx`: wa.me atualizado.
- `_shared/novo-mundo-3144.ts`: o NOVO_MUNDO_3144_INSTANCE_ID vira a constante do número principal, apontando para `8b708203-4d4e-48d1-84fd-62d07946571f`. As liberações do 3144 nos envios (tick, iniciar, pick, handler, health) passam a valer para o 0775.
- `_shared/portal-confirmacao-cliente.ts`: PORTAL_CONFIRMACAO_INSTANCIA_ID igual ao principal.
- `_shared/instancias-so-lembrete.ts`: adicionar o 0775 e manter o 3144.
- `recuperacao-quebrados-auto` (reagendamento + preventivo D-1): colocar o principal primeiro na lista de números quando ele estiver conectado e tiver o modelo.
- Publicar as funções afetadas e atualizar a memória "Novo Mundo 3144 só lembretes" com o número provisório.
- Sem novos agendamentos nem custo extra.
