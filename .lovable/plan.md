# Restaurar as abas da equipe Thiago Nogueira

## Diagnóstico confirmado
- Thiago Nogueira, Bruno, Wesley e Wesley Amaral estão com apenas Pagamentos SFTP na lista de abas.
- Os quatro também estão com a restrição exclusiva de extrator ativada e as permissões complementares de atendimento e compartilhamento desligadas.
- O histórico registra que esses acessos anteriormente incluíam áreas Meta; a lista variava entre os usuários.
- Os demais cadastros da equipe consultados ainda possuem suas listas de abas. Não aplicar uma liberação indiscriminada para toda a equipe.

## Correção
1. Recuperar a configuração anterior de cada um dos quatro usuários nos registros disponíveis, incluindo abas, atendimento, campanhas e compartilhamentos. Onde faltar comprovação, identificar a lacuna antes de conceder acesso adicional.
2. Restaurar as permissões anteriores desses quatro cadastros e desligar a restrição exclusiva ao extrator. Manter Pagamentos SFTP como aba adicional.
3. Conferir os demais integrantes da equipe e preservar suas permissões individuais; restaurar somente alterações comprovadamente relacionadas à restrição recente.
4. Preservar o isolamento da equipe: nenhuma concessão de administrador, acesso a dados da operação própria ou baixa de pagamentos do proprietário. Dentro de Pagamentos SFTP, a Amaral continua apenas com seu extrator e suas carteiras.

## Validação
- Conferir as permissões salvas de cada usuário após a restauração.
- Validar no navegador o menu e a abertura das áreas anteriormente autorizadas, além do extrator.
- Confirmar que a baixa do administrador continua inacessível à Amaral.
- Se houver mudança no controle de acesso da aplicação, testar a regra e conferir a validação do projeto antes de concluir.

## Escopo
Não alterar acordos, campanhas, pagamentos, instâncias ou limites de envio. Não criar rotinas ou consultas periódicas.
