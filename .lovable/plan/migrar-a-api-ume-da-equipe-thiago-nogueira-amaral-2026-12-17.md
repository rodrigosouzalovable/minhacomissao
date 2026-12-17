# Migrar a API UME da equipe Thiago Nogueira (Amaral)

## Resultado esperado
- Colocar somente a conta Amaral na API v2 de assessorias (`external-integrations`), usando as credenciais próprias enviadas pela UME.
- Manter a Souza e Ribeiro na configuração atual, sem trocar suas credenciais, rotas, tokens, limites ou regras de negociação.
- Impedir que uma falha da conta Amaral seja contornada com a conta da Souza e Ribeiro.

## 1. Receber as credenciais com segurança
- Abrir formulários seguros para você copiar do Vaultwarden o Client ID, o Client Secret, o usuário e a senha da API nova do Amaral.
- Usar quatro campos próprios para a API v2 do Amaral, sem alterar os campos da conta principal e sem expor valores no chat, nos testes ou nos registros.
- Manter a configuração antiga do Amaral intacta durante a preparação, evitando indisponibilidade antes da nova integração estar pronta.

## 2. Migrar somente a conta Amaral
- Atualizar o cliente compartilhado da UME para autenticar a conta Amaral no realm `external-integrations` e usar o prefixo `/integrations/external-integrations-api`, com `Authorization: Bearer`.
- Selecionar as credenciais pela conta já resolvida em `ume-conta.ts`: `padrao` continua com `UME_EXT_*`; `amaral` passa a usar somente suas novas credenciais v2.
- Manter tokens e caches separados por conta e ambiente.
- Substituir os formatos antigos de simulação, renegociação e emissão da conta Amaral pelos formatos v2 já utilizados pela conta principal.
- Remover o retorno automático da conta Amaral para a conta da Souza e Ribeiro em respostas 401/403. Falhas da conta Amaral deverão ser informadas sem consultar, emitir cobrança ou fechar acordo em nome da outra empresa.

## 3. Preservar as proteções financeiras
- Fazer a geração de cobranças do Amaral seguir a mesma resolução exata da API v2: parcela de acordo com `renegotiationId` e `paymentId`, ou parcela original com `installmentId`.
- Manter a recusa de acordos antigos sem identificadores exigidos, orientando o backoffice em vez de emitir uma cobrança aproximada.
- Não repetir automaticamente operações financeiras após timeout, 5xx ou resultado inconclusivo.
- Manter autenticação, permissões, limites por equipe, confirmação do cliente e demais regras atuais.

## Detalhes técnicos
- Arquivos principais previstos: `supabase/functions/_shared/ume-api.ts`, `_shared/ume-cobranca.ts`, `ume-acordo-api/index.ts` e `ume-boleto/index.ts`.
- O diagnóstico administrativo já existente em `ume-api-action` poderá testar explicitamente a conta Amaral, sem devolver token ou dados sensíveis.
- Não haverá nova tabela, migração, cron, polling ou canal em tempo real.
- As credenciais antigas do Amaral não serão apagadas; apenas deixarão de ser usadas depois da validação da nova API.

## Verificação
- Atualizar os testes para comprovar que Amaral e Souza e Ribeiro usam o mesmo padrão v2, porém credenciais, tokens e respostas isolados.
- Testar que uma recusa da conta Amaral nunca chama as credenciais ou os endpoints em nome da Souza e Ribeiro.
- Testar os corpos v2 de simulação, acordo e cobrança, incluindo identificadores exatos e ausência de repetição após falha inconclusiva.
- Executar os testes relacionados das funções e conferir a compilação.
- Validar a autenticação real da conta Amaral pelo diagnóstico administrativo e, se houver um caso de teste da equipe, fazer somente simulação.
- Não gerar boletos ou PIX reais, não fechar acordos e não enviar mensagens durante os testes.
