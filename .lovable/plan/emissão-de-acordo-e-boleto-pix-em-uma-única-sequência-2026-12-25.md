# Emissão de acordo e boleto/PIX em uma única sequência

## Resultado esperado
Na tela da imagem, retirar “Confirmei que este telefone é do cliente”. Depois de simular e confirmar **Efetivar acordo**, o sistema deverá:

1. Formalizar o acordo pela API oficial da UME.
2. Salvar o acordo e suas parcelas em **Meus Acordos**, para o responsável escolhido em **Lançar acordo para**.
3. Gerar automaticamente o boleto e o PIX da primeira parcela desse mesmo acordo.
4. Mostrar o resultado com as opções de copiar o PIX, copiar a mensagem e, quando a tela estiver no Inbox, enviar na conversa por ação do operador.

Não enviar mensagem automaticamente. Manter a confirmação final das condições antes da operação financeira.

## Situação confirmada no código
- A tela exige hoje a confirmação de telefone para habilitar a simulação e a efetivação.
- A efetivação já chama o salvamento local automaticamente; a emissão do boleto/PIX depende de outro botão.
- O responsável selecionado é passado ao registro local. A conta de integração e a sessão UME são resolvidas separadamente para o usuário que executa a operação: o seletor não equivale a trocar credenciais do backoffice.
- Há testes para registro automático, falha de salvamento, IDs oficiais ausentes e cópia manual.

## Alterações
### 1. Retirar a confirmação de telefone
- Remover a opção, seu estado e a exigência nos botões desta tela compartilhada entre calculadora e Inbox.
- Ajustar a validação da função que recebe os dados, sem enviar uma confirmação fictícia.
- Continuar exigindo telefone com formato válido, nome, responsável autorizado, credor, atraso e condições válidas.
- Verificar a definição atual da função de registro no Lovable Cloud antes de alterá-la. Se ela preencher confirmação de telefone automaticamente, ajustar apenas os novos registros deste fluxo para não registrar uma confirmação que não aconteceu, preservando o histórico.

### 2. Unir efetivação, registro e emissão
- Encadear os três passos, passando diretamente o resultado oficial e o ID local retornado entre eles, sem depender de uma atualização da tela para iniciar o passo seguinte.
- Usar o ID oficial do acordo e o ID oficial da primeira parcela para emitir; conferir valor e vencimento antes de liberar cópia/envio.
- Manter a tela ocupada durante toda a sequência e impedir cliques duplicados.
- Preservar as permissões de escolha do responsável e o isolamento de contas/equipes. O responsável local é o escolhido no seletor; a integração UME continua usando a conta autorizada, sem personificar outro atendente.
- Atualizar os avisos para distinguir acordo oficial efetivado, registro local concluído e boleto/PIX disponível.

### 3. Recuperar falhas sem duplicar acordo
- Se a UME recusar a efetivação, não salvar nem gerar cobrança.
- Se a UME confirmar mas o registro local falhar, preservar a efetivação e oferecer somente a retomada do salvamento; após salvar, continuar para a emissão.
- Se a emissão falhar, manter o acordo salvo e oferecer somente **Tentar gerar boleto e PIX novamente**, respeitando a recuperação de emissão existente e sem repetir automaticamente operações inconclusivas.
- Se faltarem IDs oficiais ou houver divergência, explicar o impedimento e não liberar cobrança incorreta.
- Não prometer PIX quando a UME não o devolver; mostrar o boleto disponível e informar a ausência do código.

## Limites do trabalho
- Não cancelar acordos antigos, alterar parcelas pagas, regras comerciais, comissões, campanhas ou horários.
- Não exigir nem abrir termo automaticamente.
- Não ampliar o caminho legado “já efetivado no backoffice”.
- Não refatorar a normalização de parcelas entre portal, IAGO e Inbox; manter os identificadores exatos deste fluxo.
- Sem novo agendamento, consultas periódicas ou canais de atualização. A emissão utiliza a chamada existente, agora iniciada pelo clique de efetivação.

## Detalhes técnicos
- Tela: `src/components/inbox/meta/AcordoUmeApiDialog.tsx`.
- Validação e registro: `supabase/functions/ume-acordo-api/index.ts` e a função de registro, somente se a definição atual exigir ajuste.
- Reutilizar `ume-boleto`, `pagamentosOficiaisUme`, a conferência de boleto e a mensagem personalizada existentes.
- Evitar marcar `telefoneConfirmado: true` ou gravar data/autor de confirmação sem ação real.

## Verificação e entrega
- Atualizar testes para simular sem confirmar telefone; efetivar → salvar → emitir; responsável selecionado; IDs exatos; falhas em cada etapa; retomada sem nova efetivação; ausência de IDs; boleto divergente; cópia/envio somente por ação manual.
- Executar os testes envolvidos e conferir a compilação.
- Conferir a tela no navegador com respostas controladas, sem criar acordo real nem enviar mensagem a cliente durante o teste.
- Publicar as funções alteradas e informar o resultado, separando a verificação técnica de uma emissão real que não foi realizada.
