# Login UME: "usuário ou senha incorretos" com a senha certa

## O que provavelmente acontece
- O login agora tenta primeiro a entrada das assessorias (consultancy). Os usuários dos atendentes (ex.: rodrigo.souza@souzaeribeiro.com.br) existem só na entrada dos analistas (analysts), então a consultancy diz "senha incorreta".
- Depois a entrada dos analistas é tentada, mas está bloqueada pela UME ("Client not allowed for direct access grants").
- O sistema mostra a mensagem de senha incorreta, porque foi a escolhida como "mais útil", o que esconde a causa real.

## Passos
1. Confirmar nos registros da função de login qual resposta cada entrada deu na tentativa do Rodrigo, sem ler nem registrar a senha.
2. Corrigir a mensagem: quando a consultancy recusar a senha e a analysts estiver bloqueada, mostrar "Seu usuário UME não está liberado no acesso das assessorias. Peça à UME para liberá-lo (realm consultancy)." em vez de "senha incorreta".
3. Entregar um texto pronto para a UME pedindo uma destas soluções: (a) criar ou liberar os usuários dos atendentes no realm consultancy; ou (b) reativar o login por senha do client backoffice no realm analysts.
4. Opcional, só com a sua autorização: enquanto a UME não resolve, deixar a calculadora consultar e enviar pela conta da empresa. Isso vai contra a regra atual de usar o login do próprio atendente nos acordos, por isso não entra sem o seu ok.

## Detalhes técnicos
- `_shared/ume-sessao.ts` `pedirToken`: guardar o resultado de cada porta separadamente. A combinação consultancy=`invalid_grant` + analysts=`unauthorized_client` gera um novo código `usuario_nao_liberado_consultancy`, tratado em `ume-login/index.ts`.
- Fazer o deploy de `ume-login` e testar com um usuário inexistente (sem credenciais reais).
