# Todas as opções no lançamento da Calculadora UME

## Objetivo
Em **Opção para lançar**, permitir escolher **À vista (1x), 2x, 3x, 4x e assim por diante até 18x**, quando o limite da equipe e o valor da parcela permitirem.

## Diagnóstico confirmado
Na tabela **Sem Juros + 10%**, a calculadora monta apenas as opções 1x, 2x, 4x, 8x, 10x, 12x e 18x. O seletor de lançamento reutiliza essa lista reduzida, por isso não oferece os números intermediários. As imagens mostram esse mesmo comportamento, mesmo com o limite da equipe configurado em 18x.

## Alteração
1. Gerar uma lista completa especificamente para **Opção para lançar**, sem depender da grade resumida da proposta.
2. Na tabela **Sem Juros + 10%**, manter à vista igual ao principal e calcular cada opção de 2x até o limite da equipe sobre principal +10%, com o arredondamento atual.
3. Preservar os valores fornecidos pelas tabelas Padrão e Desconto Especial e seu complemento existente; não criar condições novas para essas tabelas.
4. Manter a parcela mínima de R$100: opções abaixo desse valor não poderão ser lançadas. Com teto de 18x e valores suficientes, o seletor terá todas as 18 opções, contando à vista.
5. Ao escolher uma opção intermediária, preencher o lançamento com a quantidade e o total correspondentes. Se o limite ou a tabela mudar, não manter uma seleção inválida.

## Preservar
- Limites independentes de cada equipe.
- Grade resumida exibida acima e textos das propostas, sem ampliar mensagens ao cliente como efeito desta mudança.
- Simulação, confirmação, formalização e registro pela API oficial da UME.
- Nenhum envio, boleto ou acordo automático.
- Nenhuma nova rotina ou consulta periódica.

## Validação
- Testar a lista completa de 1x a 18x e os valores intermediários da tabela Sem Juros +10%.
- No exemplo das imagens: principal de R$2.015,00, total parcelado de R$2.216,50; verificar 3x de R$738,83, 6x de R$369,42 e 18x de R$123,14.
- Testar teto de 10x, parcela mínima de R$100 e seleção que deixa de ser válida.
- Conferir no navegador o seletor e o preenchimento do diálogo ao escolher uma opção intermediária, sem efetivar acordo real nem enviar mensagens.

## Detalhes técnicos
Separar a geração das opções de lançamento da grade resumida em `ConsultaUmeDialog.tsx`, com cálculo puro testável. Reutilizar os totais e a filtragem por teto existentes; manter o contrato de `propostaDaCalculadora` e o fluxo de `AcordoUmeApiDialog` sem alterações na integração ou no banco.
