# Migrar a integração UME para a nova API de cobrança

## Objetivo
Voltar a gerar e enviar PIX/boleto no portal de negociação, no Inbox, pelo IAGO e nas segundas vias, usando os novos acessos da UME sem expor credenciais e sem alterar as regras comerciais dos acordos.

## O que foi confirmado
- O cliente atual ainda usa o realm `consultancy`, o caminho antigo `/communications/saas-consultancy/coordinator/v1`, o header `X-Authorization` e a rota bloqueada `/invoices/chatbot`.
- O manual novo exige o realm `external-integrations`, `Authorization: Bearer` e a base `/integrations/external-integrations-api`.
- A antiga emissão única foi dividida entre boleto de parcelas da dívida e boleto de parcela de acordo. A nova API exige os IDs das parcelas e, após o acordo, `renegotiationId` e `paymentId`.
- O compartilhamento da UME expira em 22/12 e resta uma abertura. Ela será usada na execução para cadastrar os acessos; nenhuma credencial será exibida, copiada para o código ou registrada em logs.

## Etapas

### 1. Cadastrar e validar os acessos
- Ler a última abertura do compartilhamento e salvar as credenciais de homologação e produção como segredos exclusivos do servidor, com nomes próprios para a nova API.
- Testar apenas a obtenção de token nos dois ambientes, sem criar cobrança ou acordo.
- Preservar as credenciais antigas para referência e manter a conta da equipe Amaral isolada: os novos acessos da Souza e Ribeiro não serão usados para o parceiro.

### 2. Migrar o cliente compartilhado da UME
- Atualizar `_shared/ume-api.ts` para o novo realm, header, URLs e campos: `customerId`, `installmentIds`, `discountAmount` e `monthlyInterestRate`.
- Implementar as novas rotas de simulação e efetivação de boletos e acordos.
- Normalizar as respostas novas (`invoiceId`, `amount`, `dueDate`, `url` e `paymentMethods`) para o formato já usado pelas telas e mensagens, incluindo PIX, linha digitável e link do boleto.
- Manter o cache de token e o limite atual de 30 requisições por minuto. Não repetir automaticamente uma efetivação após timeout, erro 5xx ou resposta de sucesso, pois a API nova não tem idempotência.

### 3. Corrigir a emissão da primeira parcela e das segundas vias
- Para dívida original, usar `POST /collections/invoices` com os `installmentIds` do SFTP.
- Após fechar um acordo, usar o `renegotiationId` e o `paymentId` da parcela correta em `/collections/renegotiations/{id}/invoices`.
- Guardar esses identificadores no acordo e em suas parcelas para que a segunda via seja emitida da parcela certa, com valor e vencimento coerentes.
- Acordos antigos que não possuem esses identificadores não poderão seguir automaticamente pela nova rota; nesses casos, mostrar orientação para emissão no backoffice em vez de arriscar uma cobrança da dívida errada.

### 4. Atualizar todos os fluxos afetados
- Portal: `portal-efetivar-acordo` e `portal-pix-parcela`.
- Atendimento: `ume-acordo-api`, `ume-boleto`, `ume-parcela-atraso` e o resumo exibido no `AcordoUmeApiDialog`.
- Automação: `_shared/iago-acordo-auto.ts` e os pontos de `iago-atendimento` que emitem PIX/boleto.
- Ferramenta administrativa `ume-api-action`: atualizar as simulações e retirar a consulta por uma rota que deixou de existir.
- Não alterar a consulta pública da calculadora, que usa uma fonte separada e não depende dessas credenciais.

### 5. Erros, registros e segurança
- Traduzir os novos erros `title`/`detail` para mensagens úteis ao atendente, sem expor segredos ou dados desnecessários.
- Manter os logs de acordo e boleto, agora com os identificadores necessários para rastrear a operação.
- Não informar que PIX/boleto foi emitido quando a UME não devolver pelo menos um meio de pagamento válido; preservar o aviso ao administrador e o encaminhamento para atendimento humano.

## Validação
- Criar testes para os corpos das requisições, conversão das respostas, escolha da parcela do acordo, persistência dos identificadores e ausência de repetição automática em falhas inconclusivas.
- Validar autenticação em homologação e produção e executar somente simulações, que não criam efeito financeiro.
- Publicar as funções afetadas e conferir os fluxos no navegador com respostas controladas; nenhum boleto ou acordo real de teste será criado sem autorização específica.
- Rodar os testes do projeto e a compilação. A confirmação financeira completa ficará para a próxima operação real ou para um teste real separadamente autorizado.

## Detalhes técnicos
- Principal alteração: `supabase/functions/_shared/ume-api.ts`.
- Migração enxuta: `acordos.ume_renegotiation_id` e `pagamentos.ume_payment_id`, sem mudar valores, comissões, vencimentos ou permissões existentes.
- Deploy somente das funções UME/portal/IAGO afetadas, sem novos agendamentos, polling ou rotinas automáticas de custo adicional.
