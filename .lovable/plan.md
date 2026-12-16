# Separar o limite de parcelas da calculadora UME por equipe

## Situação confirmada

A calculadora usa a mesma configuração `global` para todos os usuários, tanto no Inbox quanto na calculadora avulsa. A configuração atual está em 18 parcelas e foi salva por Rodrigo. Administradores e donos de caixas podem alterar essa mesma configuração. Isso permite que uma equipe sobrescreva o limite da outra; o registro guarda somente a última alteração e não comprova quem definiu 10 anteriormente.

O sistema já identifica a equipe UME dos usuários: Rodrigo pertence à operação padrão, e Thiago Nogueira, Bruno e os colaboradores da operação Amaral estão marcados na outra equipe.

## Resultado esperado

- Rodrigo salva até 18 parcelas e esse limite vale para seus colaboradores, em todas as caixas de sua operação e na calculadora avulsa.
- Thiago e seus gestores autorizados salvam o limite da equipe deles, como 10 parcelas, sem modificar o de Rodrigo.
- Colaboradores seguem o limite de sua equipe e não recebem permissão nova para alterá-lo.
- A separação não modifica credenciais UME, contas de cobrança, acordos existentes, IAGO, campanhas nem regras do portal.

## Implementação

1. Separar as configurações das duas equipes aproveitando a tabela atual. Inicializar a operação de Rodrigo em 18 e a outra operação com o valor global vigente no momento da migração, sem presumir que Thiago escolheu 10. Depois, cada operação salva seu próprio valor.
2. Resolver a equipe pelo usuário autenticado e pelo cadastro de equipe já existente. Impedir no servidor leitura e alteração da configuração da outra equipe, mesmo se alguém tentar enviar uma solicitação manual. Manter os critérios atuais de administrador ou dono de caixa, limitados à própria equipe.
3. Atualizar a calculadora compartilhada pelo Inbox e pela página avulsa para carregar e salvar apenas a configuração da equipe. Aguardar a identificação da equipe antes de habilitar consultas e edição; erros não devem provocar uso silencioso do limite de outra operação.
4. Substituir os textos “todas as caixas” por “sua equipe”, explicando que o limite vale para todas as caixas da mesma operação. Remover o limite mutável compartilhado entre instâncias da calculadora e passar o valor explicitamente às funções que montam propostas.
5. Verificar a separação com testes e conferir as duas telas. Atualizar a regra técnica antiga que descreve um único limite global.

## Verificações

- Rodrigo salva 18; Thiago ou um gestor autorizado da equipe dele salva 10; Rodrigo e seus colaboradores continuam com 18.
- Alterar novamente o limite de Rodrigo não modifica o limite da equipe Thiago.
- Um colaborador comum não consegue salvar limites.
- Uma tentativa de alterar a configuração de outra equipe é recusada no servidor.
- Inbox e calculadora avulsa mostram o mesmo limite para o mesmo usuário, inclusive depois de fechar, reabrir e recarregar.
- Duas calculadoras abertas não compartilham estado indevidamente.

## Detalhes técnicos

Usar chaves de equipe na tabela `ume_teto_parcelas_caixa`, mantendo a coluna existente e sem renomear a tabela. Migrar as políticas de acesso e a função de autorização para a associação real em `user_permissions.equipe_ume`, sempre validando o usuário autenticado. A linha global antiga deixa de alimentar a calculadora e não aceita novas alterações por usuários.

A alteração será aplicada por migração da Lovable Cloud. As consultas permanecem pontuais, sem novos agendamentos, canais de atualização ao vivo ou consultas periódicas. São apenas duas configurações pequenas; não há necessidade de aumentar a instância.
