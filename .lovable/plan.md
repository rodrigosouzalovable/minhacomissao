# Lançar acordos UME e Odres Cred pela Calculadora UME

## Resultado esperado

Depois de consultar um CPF na aba **Calculadora UME**, o atendente poderá escolher uma proposta e lançar o acordo pela API oficial da UME, sem precisar abrir uma conversa no Inbox.

O acordo ficará registrado no backoffice da UME e em **Meus Acordos**, com o credor correto, as parcelas e os identificadores oficiais necessários para futuras cobranças. Nenhuma mensagem, boleto ou PIX será enviado automaticamente.

## Fluxo na calculadora

1. Após a consulta, exibir a ação **Lançar acordo pela API** junto às propostas já calculadas.
2. Ao abrir o lançamento, preencher CPF, nome, credor, total e quantidade de parcelas conforme a opção escolhida; permitir informar o primeiro vencimento e revisar os valores antes de continuar.
3. Manter a seleção explícita entre **UME** e **Odres Cred**, sem deduzir o credor apenas pelo texto digitado ou por dado incerto.
4. Exigir telefone válido e confirmação de que ele pertence ao cliente, além dos dias de atraso conforme as regras atuais. O administrador poderá escolher o operador responsável; os demais lançam para si mesmos.
5. Exigir uma simulação oficial atualizada e uma confirmação final antes da efetivação real. Qualquer alteração de total, parcelas ou vencimento invalida a simulação anterior.
6. Após a confirmação da UME, salvar o acordo e suas parcelas localmente, vinculando `renegotiationId` e os `paymentId` devolvidos pela API.
7. Abrir a emissão obrigatória do termo, permitindo envio na conversa localizada pelo telefone ou download do documento.
8. Após o lançamento, oferecer apenas ações manuais para gerar e copiar o boleto/PIX da primeira parcela; o envio pelo WhatsApp continua disponível quando houver uma conversa.

## Regras e proteções

- Aplicar no servidor o limite de parcelas da equipe, o mínimo de R$ 100 por parcela e as regras comerciais vigentes: à vista pelo principal e parcelado pelo principal mais 10%, sem valores abaixo do principal.
- Manter os limites independentes das equipes Souza e Ribeiro e Thiago Nogueira, bem como a seleção isolada da conta UME de cada operação. Nunca usar a conta de uma equipe como alternativa da outra.
- Preservar as regras de dias de atraso e a exigência de confirmação do telefone e formalização do termo.
- Não efetivar quando faltarem os identificadores oficiais das parcelas exigidos pela API; mostrar a orientação real em vez de inventar dados ou criar um acordo divergente.
- Não repetir automaticamente uma efetivação cujo retorno seja inconclusivo. Se a UME confirmar o acordo e o registro local falhar, permitir retomar somente o registro local, sem efetivar novamente na UME.
- Impedir duplicidade local ao reabrir ou repetir a conclusão de um acordo já vinculado ao mesmo identificador oficial.
- Não alterar o IAGO, o portal público, os acordos antigos, os lembretes ou o fluxo atual de cobranças.

## Validação

- Testar proposta à vista e parcelada para UME e Odres Cred, incluindo arredondamento da última parcela e parcela mínima.
- Testar limites diferentes por equipe e confirmar que uma equipe não herda o limite nem a conta da outra.
- Testar alteração dos dados após a simulação, ausência de confirmação, telefone não confirmado e credor não selecionado.
- Testar recusa da UME, falta de parcelas oficiais, resposta inconclusiva sem nova tentativa automática e falha do registro local após sucesso externo.
- Testar prevenção de duplicidade e preservação dos identificadores usados na emissão posterior de boleto/PIX.
- Conferir no navegador o fluxo completo com respostas simuladas, inclusive a abertura do termo e a atualização de Meus Acordos, sem criar acordos, cobranças ou mensagens reais durante os testes.

## Detalhes técnicos

- Reutilizar o fluxo de `AcordoUmeApiDialog` e a função `ume-acordo-api`, adaptando o componente para operar também sem `conversaId` e sem `onEnviar`.
- Separar a conclusão do registro local da ação de enviar o boleto na conversa, pois a calculadora avulsa não possui uma conversa vinculada.
- Fazer o registro local e suas parcelas de forma atômica e autorizada, com retomada pelo identificador oficial já obtido; aproveitar os campos existentes em `acordos` e `pagamentos`, sem criar uma nova tabela.
- Reforçar no servidor as mesmas validações comerciais exibidas na tela e invalidar a simulação quando seus parâmetros mudarem.
- Reutilizar `FormalizarTermoDialog` para concluir a formalização por envio ou download.
- Manter as chamadas somente sob ação do usuário: nenhum cron, polling, canal Realtime ou rotina automática nova.

## Dependências externas

- A disponibilização da interface não comprova uma efetivação real. A produção da API oficial ainda precisa ser validada quando a UME estiver respondendo normalmente.
- Para a equipe Thiago Nogueira, o lançamento continuará bloqueado enquanto a UME não liberar a autenticação da conta Amaral; a conta Souza e Ribeiro não será usada como substituta.

## Ideia maior, fora deste escopo

Unificar a normalização dos identificadores oficiais entre Inbox, portal e IAGO, inclusive para segundas vias e acordos antigos. Essa mudança deve ser avaliada e aprovada separadamente.
