# Corrigir o erro genérico da calculadora UME

## Causa confirmada

A mensagem “Edge Function returned a non-2xx status code” é apenas o erro genérico exibido pela tela, que descartava o corpo da resposta do servidor. O limite de 18 parcelas por equipe não é a causa.

Embora `cpf_confirmado_em` esteja vazio nos registros do telefone `5584992185774`, a carteira oficial UME contém o CPF `701.127.714-59` associado a esse mesmo telefone. Portanto, a consulta do print é autorizada e foi concluída com sucesso durante a verificação. Os logs também registraram timeouts intermitentes da UME, que já possuem orientação própria. Para uma conversa sem nenhum vínculo aceito, o servidor responde HTTP 409 com a orientação: “O CPF não está confirmado para o telefone desta conversa. Confira o cadastro antes de consultar a dívida.”

## Correção

1. Fazer a calculadora ler o conteúdo das respostas de erro da função, em vez de exibir somente a mensagem genérica da biblioteca.
2. Quando a resposta for `identidade_nao_confirmada`, mostrar claramente que o CPF precisa ser confirmado para o telefone da conversa antes de consultar a dívida. Não exibir proposta, valores nem parcelas nesse estado.
3. Manter respostas úteis para sessão expirada, CPF inválido, indisponibilidade da UME e falha de conexão, sem transformar erros esperados em uma mensagem técnica.
4. Preservar a validação de identidade no servidor. Não adicionar atalho para consultar sem vínculo oficial e não marcar o CPF como confirmado manualmente.
5. Manter inalterados os limites independentes das equipes, credenciais UME, regras de desconto, IAGO e demais calculadoras.

## Verificações

- Simular uma resposta 409 na conversa de Alanderson e conferir que a tela apresenta a orientação de confirmação do cadastro, sem a mensagem genérica e sem proposta.
- Confirmar no servidor que nenhuma consulta externa ou proposta é produzida enquanto o vínculo estiver sem validação.
- Testar a consulta real de Alanderson, cujo vínculo consta na carteira oficial, e uma consulta na calculadora avulsa para garantir que a proposta continua aparecendo e respeita o limite da equipe.
- Testar as respostas 401, 409 e falhas sem corpo de resposta, garantindo mensagens compreensíveis e sem repetição automática.
- Executar os testes da calculadora, a verificação de compilação e uma conferência no Inbox.

## Detalhes técnicos

Ajustar o tratamento assíncrono do `supabase.functions.invoke` em `ConsultaUmeDialog.tsx` para extrair `message` ou `error` do corpo JSON disponível em `FunctionsHttpError.context`, com alternativa segura quando não houver corpo legível. Manter o HTTP 409 e a chamada a `verificarIdentidadeCobranca` no servidor.

Adicionar testes pequenos para o interpretador de erros e para a regra de que falha de identidade não libera dados. Não há mudança de banco, novos agendamentos, consultas periódicas ou aumento de custo recorrente.