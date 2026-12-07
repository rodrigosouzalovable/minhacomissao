# IAGO: negociação fechada sempre com a etiqueta do Rodrigo

## O que aconteceu com a Silmares
- A conversa recebeu as etiquetas "ACORDO FECHADO" e "Aguardando Humano", mas a etiqueta de atendente foi da Fernanda.
- O IAGO só aplica a etiqueta do Rodrigo quando ele mesmo registra o acordo no sistema. Nesse caso a cliente aceitou as 8x, mas o acordo ainda não foi registrado, porque faltava a data de pagamento ou o registro automático foi recusado. A conversa foi passada para uma pessoa, e o rodízio escolheu a Fernanda.

## O que muda
1. Sempre que o IAGO marcar a negociação como fechada, a conversa recebe a etiqueta "Atendente: RODRIGO RIBEIRO DE SOUZA". Isso vale mesmo quando o acordo ainda vai ser registrado por uma pessoa e para qualquer credor, Novo Mundo incluído. A conversa não passa pelo rodízio e a etiqueta de outro atendente é trocada.
2. Se essa conversa for passada para uma pessoa depois, ela continua com o Rodrigo, como já acontece com os acordos que o IAGO registra.
3. A conversa da Silmares passa da etiqueta da Fernanda para a do Rodrigo. Outras conversas com "ACORDO FECHADO" fechadas pelo IAGO só hoje e com etiqueta de outro atendente também são corrigidas, depois de eu te mostrar a lista.

## Detalhes técnicos
- `iago-atendimento/index.ts`: em `transferirParaHumano`, a condição que aplica `aplicarEtiquetaRodrigo` passa a incluir `acordoFechado` do turno e o estado já marcado como fechado. O caminho com `escalar && acordoFechado` deixa de chamar `transferir_iago_para_humano_rodizio`.
- O estado guarda um marcador de negociação fechada, para que transferências posteriores também vão para o Rodrigo.
- A função será publicada de novo. Não haverá nova rotina automática nem custo extra.
- Atualizar a memória "Acordo do IAGO fica com Rodrigo" para incluir negociações fechadas que ainda não foram registradas.
