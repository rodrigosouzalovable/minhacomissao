# Portal: PIX/boleto não chega na confirmação

## O que foi verificado
- Os acordos do portal estão sendo fechados normalmente na UME (34 hoje, todos com sucesso).
- A mensagem de confirmação sai, mas sem PIX/boleto, porque a emissão da 1ª parcela está falhando.
- Nenhum PIX/boleto foi emitido pelo sistema desde 11/12 às 14h38 (BRT) — nem no portal, nem pelo IAGO, nem pela calculadora. Até então saíam 20–50 por dia.
- Hoje a falha é silenciosa: o portal não registra o motivo da recusa da UME, só segue sem o PIX.

## Passos
1. Registrar o status e a resposta da UME quando a emissão falhar (portal e função de boleto), e fazer uma emissão de teste para um acordo de hoje para ver o motivo real.
2. Corrigir conforme o motivo encontrado:
   - erro do nosso lado (formato do pedido, data de vencimento, conta usada após a mudança da equipe do Thiago): ajustar o pedido;
   - recusa da própria UME (permissão da conta, endpoint desativado): preparar a mensagem pronta para você enviar à UME.
3. Tentar de novo uma vez antes de desistir, e se ainda falhar, deixar o acordo marcado como "boleto pendente" (já acontece) e avisar o admin.
4. Depois de corrigido, reenviar o PIX/boleto aos clientes que fecharam pelo portal desde 11/12 sem receber (apenas quem ainda não pagou), pela mesma conversa da confirmação.

## Detalhes técnicos
- `portal-efetivar-acordo` chama `umeApi.gerarBoletoUnico` (`POST /invoices/chatbot`); quando `bol.ok` é falso não há log. Último registro em `ume_boleto_log`: 2026-12-11 17:38 UTC.
- Reenvio: acordos com `boleto_enviado=false` e observação "fechado pelo cliente no portal" desde 11/12, sem pagamento; envio por `send-whatsapp-meta-text`/0202 como na confirmação original. Sem nova rotina automática.
