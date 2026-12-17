# Corrigir emissão de boleto e PIX da equipe Thiago Nogueira

## Diagnóstico confirmado

- O print mostra a conta Amaral e o CPF 801.354.803-10, com cadastro e valores disponíveis na calculadora.
- A consulta salva em 17/12/2026 às 19:30 UTC identifica o cliente pelo código 16822261.
- Não existem registros desse CPF em `ume_carteira_clientes`, `ume_carteira_parcelas` ou acordos locais.
- `gerarBoletoCpf` exige identificadores de parcelas do SFTP quando não encontra um acordo. Sem esses identificadores, retorna uma falha local antes de solicitar a emissão à UME.
- `ume-parcela-atraso` passa apenas a descrição dessa falha ao tradutor, perdendo o código `INSTALLMENT_NOT_FOUND`. Por isso a tela atribui à UME uma recusa que aconteceu no próprio sistema.
- A calculadora lê um relatório independente da autenticação da API de cobrança. Exibir valores não comprova que a autenticação do Amaral esteja liberada. O estado atual dessa autenticação ainda precisa ser verificado.

## Resultado esperado

Permitir à equipe Amaral emitir uma cobrança somente quando houver identificadores oficiais e autorizados das parcelas, inclusive para clientes fora do SFTP se a API oferecer essa consulta. Quando faltar acesso ou informação necessária, explicar o motivo real, sem atribuir uma falha local à UME e sem usar a conta Souza e Ribeiro.

## Etapas

1. Repetir o diagnóstico de autenticação do Amaral, sem gerar boleto, PIX, acordo ou mensagem. Se houver recusa de acesso, classificar o motivo e informar exatamente qual liberação a UME precisa fazer; não presumir que o problema anterior continua.
2. Verificar a documentação oficial disponível para consulta de parcelas em aberto por cliente na API de assessorias. Confirmar rota, campos, permissões e comportamento antes de implementar. Se essa consulta não estiver documentada ou autorizada, não inventar uma rota nem códigos: indicar essa dependência e manter a emissão segura pelo backoffice.
3. Corrigir a identificação e apresentação das falhas locais: ausência de parcela no SFTP, ausência de identificadores de acordo e erro de leitura não serão mostrados como recusas da UME. Preservar o código de erro até a resposta à tela.
4. Se a consulta oficial estiver disponível e a autenticação funcionar, adicionar a busca sob demanda para Amaral quando faltarem parcelas locais. Validar cliente, conta, credor e situação das parcelas antes de utilizar seus identificadores. Não escolher arbitrariamente uma parcela quando houver ambiguidade.
5. Aplicar a mesma resolução aos caminhos manuais de atualização da parcela, geração de boleto e carregamento/simulação do acordo da equipe Amaral que hoje dependem do SFTP. Preservar o funcionamento da Souza e Ribeiro, limites de parcelamento de cada equipe e exigências de confirmação financeira.
6. Testar ausência de SFTP, parcela oficial válida, múltiplas parcelas, parcela paga, recusa de acesso, falha de leitura e ausência de códigos de acordos antigos. Conferir a mensagem no navegador com o acesso da equipe afetada ou simulação explicitamente identificada. Não emitir cobranças reais nos testes.

## Detalhes técnicos

- Revisar `_shared/ume-cobranca.ts`, `_shared/ume-erros.ts`, `ume-parcela-atraso`, `ume-boleto` e `ume-acordo-api` nos caminhos afetados.
- Manter `contaUmeDoUsuario` e credenciais `UME_AMARAL_EXT_*` como origem exclusiva das chamadas Amaral, sem fallback para `padrao`.
- Usar respostas estruturadas para distinguir falhas locais de respostas HTTP da UME.
- Preservar `renegotiationId`, `paymentId` e `installmentId` exatos; nunca gerar identificadores a partir dos valores da calculadora.
- Não repetir operações financeiras após timeout, resposta inconclusiva ou falha 5xx.
- Não criar tabela, cron, polling ou canal em tempo real. Uma eventual leitura oficial adicional será sob demanda; antes de ativá-la, apresentar o impacto de consumo e obter a confirmação prevista nas regras do projeto.

## Dependências e critérios de conclusão

- Uma mensagem correta pode ser corrigida no sistema independentemente da liberação da API.
- A emissão para clientes fora do SFTP depende da autenticação do Amaral e de uma consulta oficial que forneça identificadores autorizados. Se faltar documentação ou liberação, registrar essa pendência sem declarar a emissão corrigida.
- Concluir apenas após testes dos caminhos alterados e verificação da tela; distinguir testes simulados de consultas reais.
