# Equipe do Thiago Nogueira usa um único login UME (conta Amaral)

## Situação atual (verificada no código)
- A equipe do Thiago (marcada como "Equipe Thiago (Amaral)" em Usuários) já cai na conta UME do Thiago quando o atendente não tem login próprio salvo.
- Mas, se alguém da equipe tiver um login individual salvo, ele é usado no lugar da conta do Thiago.
- E, se a exigência de login individual for religada no futuro, a equipe do Thiago voltaria a precisar de login próprio.
- A calculadora mostra "Usando a conta da empresa até a UME liberar o login individual", texto que não serve para a equipe do Thiago.

## O que muda
- Toda a equipe do Thiago passa a usar sempre e somente a conta UME do Thiago, na calculadora, no boleto, na consulta de parcelas e no fechamento de acordo.
- Logins individuais salvos de pessoas da equipe do Thiago são ignorados e encerrados.
- A exigência de login individual nunca vale para a equipe do Thiago, mesmo se for religada para a Souza e Ribeiro.
- Na calculadora, a equipe do Thiago não vê o campo de login; vê "Usando a conta UME do Thiago (Amaral)".
- Se a UME recusar a conta do Thiago para um contrato de outra loja, continua a regra atual de tentar pela conta da assessoria.
- No nosso sistema, cada boleto e acordo segue registrado com o atendente que pediu (comissão e ranking sem mudança).

## Detalhes técnicos
- `_shared/ume-conta.ts`: helper `usaContaUnica(conta)` = `conta === 'amaral'`.
- `ume-boleto`, `ume-parcela-atraso`, `ume-acordo-api`: quando a conta do usuário é `amaral`, não buscar `sessaoUme` nem checar `loginIndividualObrigatorio`; usar `alvoUme` da conta `amaral`.
- `ume-login`: `status` para equipe `amaral` retorna `{ativo:true, empresa:true, conta:'amaral', usuario:'Conta UME do Thiago (Amaral)'}`; ação `entrar` recusada com mensagem explicativa; apaga sessões em `ume_sessoes_usuario` desses usuários.
- `UmeLoginBox.tsx`: texto específico quando `conta === 'amaral'`.
- Teste Deno em `ume-conta.test.ts` para a regra; deploy das 4 funções; regra no `AGENTS.md`.
