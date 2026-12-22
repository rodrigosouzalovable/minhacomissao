# Ajustar a mensagem copiada com boleto e PIX

## Resultado esperado
- Para Odres Cred, substituir a indicação do antigo site e do App UME por: “Você também pode acompanhar seu acordo pelo nosso portal de negociação: https://meusacordos.com.br/odrescred”.
- Para UME, usar a mesma frase com https://meusacordos.com.br/ume.
- Manter o primeiro vencimento e o valor do boleto no início e acrescentar “Próximos vencimentos:”, seguido de uma linha para cada parcela da 2ª até a última, com número e data.
- Preservar o envio em duas partes: primeiro a mensagem completa com boleto e depois somente o código PIX copia e cola.

## Alterações
1. Atualizar `src/lib/mensagemBoletoPix.ts` para escolher o portal conforme o credor e montar a lista completa dos vencimentos seguintes.
2. Em `src/components/inbox/meta/AcordoUmeApiDialog.tsx`, fornecer à mensagem a mesma agenda de parcelas usada no acordo:
   - nas efetivações pela API, usar as datas oficiais devolvidas e validadas, ordenadas pelo número da parcela;
   - no fluxo legado já efetivado no Backoffice, usar a mesma agenda mensal criada para o registro local;
   - manter a data e o valor reais do boleto da primeira parcela, sem recalcular o acordo.
3. Posicionar os vencimentos seguintes logo abaixo de “1º vencimento” e “Valor deste boleto”, antes do link do boleto e do portal.
4. Não alterar valores, centavos da última parcela, efetivação, emissão do boleto, links do PDF ou a separação/retomada do PIX.

## Verificações
- Testar a frase e o link específicos de UME e Odres, garantindo que o App UME e o site antigo não apareçam nessas mensagens.
- Testar o exemplo de 10 parcelas iniciado em 23/12/2026, com a 2ª em 23/01/2027, a 3ª em 23/02/2027 e assim por diante até a última.
- Testar datas oficiais que não sigam uma sequência mensal simples, para confirmar que a cópia não as substitui por datas presumidas.
- Testar acordo à vista, diferença de centavos na última parcela, ausência de PIX e uso de linha digitável.
- Confirmar que o PIX continua puro e separado e que uma falha no envio não repete a parte já entregue.
- Conferir no navegador a cópia para UME e Odres com respostas simuladas, sem criar acordos, boletos ou mensagens reais.

## Escopo técnico
A mudança fica no formato da mensagem e no repasse das datas já existentes no lançamento. Não exige migração, nova rotina, nova consulta automática nem publicação de função de servidor, portanto não adiciona custo recorrente.