# Restringir a Amaral somente ao extrator de pagamentos

## Objetivo
Thiago Nogueira, Bruno, Wesley e Wesley Amaral devem acessar exclusivamente o **Extrator de pagamentos / Amaral**, para arquivos de **UME, Odres Cred e Aiva**. Eles não poderão abrir **Baixa dos meus acordos**, a antiga área SFTP do administrador nem outras telas internas.

## Situação confirmada
- Os quatro cadastros são funcionários da equipe `amaral`, mas suas permissões ainda incluem Inbox Meta, Envio Meta, Configuração Meta e, conforme o usuário, Templates, Blacklist, UAZAPI ou Campanhas.
- Alguns também possuem compartilhamento de Inbox ou permissão para ver campanhas.
- A tela de pagamentos já esconde a baixa de não administradores, porém várias rotas internas usam apenas autenticação e continuariam acessíveis pelo endereço direto.
- O extrator aceita atualmente tanto as duas carteiras da Amaral quanto as duas carteiras do administrador.
- As rotinas de baixa no banco já exigem administrador ou serviço interno; essa proteção será preservada.

## Alterações
1. **Revisar as permissões dos quatro acessos**
   - Deixar `abas_permitidas` somente com `/pagamentos-sftp`.
   - Desligar acessos complementares a campanhas, Inbox compartilhado, acordos compartilhados, atendimento Meta e modo parceiro Meta.
   - Manter os cadastros, a equipe Amaral e o histórico; não excluir usuários, instâncias ou dados.

2. **Bloquear todas as outras áreas internas**
   - Reconhecer a restrição pela equipe Amaral já cadastrada, sem criar uma nova função administrativa.
   - Ao entrar, encaminhar esses usuários diretamente para `/pagamentos-sftp?aba=extrator`.
   - Redirecionar qualquer outra rota privada para o extrator, inclusive `/pagamentos-sftp?aba=baixa`, `/admin/sftp-ume`, acordos, Inbox e Configuração Meta.
   - Mostrar no menu somente o extrator, sem atalhos, alertas ou indicadores das demais operações.
   - Aplicar a restrição antes de qualquer privilégio de administrador para que uma alteração futura de papel não reabra a baixa por engano.

3. **Separar os arquivos permitidos**
   - Para a Amaral, aceitar somente a carteira `209701249` (**UME / Aiva**) e `201887125` (**Odres Cred**).
   - Recusar as carteiras `201845262` e `217490215`, que pertencem ao administrador, com aviso claro antes de montar a prévia ou o Excel.
   - Para a Amaral, apresentar uma única área chamada **Extrator de pagamentos / Amaral**, sem o seletor que inclui a baixa.
   - Manter para o administrador as duas operações atuais e o acesso às próprias carteiras.

4. **Preservar o extrator**
   - Manter CPF, nome, credor, contrato, valor da parcela, valor pago e data efetiva no Excel.
   - Não executar baixas, não alterar acordos e não enviar arquivos para outra empresa.
   - Não criar rotinas, agendamentos ou consultas periódicas; a mudança reduz o acesso e não aumenta o consumo da Cloud.

## Validação
- Conferir no banco que somente os quatro cadastros ficaram com a única aba permitida e sem os acessos operacionais complementares.
- Testar os quatro perfis no navegador: entrada direta no extrator, menu restrito e redirecionamento das rotas proibidas.
- Confirmar que `?aba=baixa` não revela a baixa para a Amaral.
- Importar arquivos de teste das carteiras da Amaral e gerar o Excel; tentar arquivos das carteiras do administrador e confirmar a recusa.
- Entrar como administrador e confirmar que **Baixa dos meus acordos** e o extrator continuam disponíveis.
- Executar os testes automatizados das regras de acesso e de carteiras, sem realizar baixas reais.

## Detalhes técnicos
- Centralizar a identificação da equipe restrita e a autorização das carteiras em uma regra compartilhada de frontend.
- Usar essa regra no controle de rotas, na rota inicial, no layout e em `PagamentosSftp`.
- Aplicar uma atualização de dados apenas às quatro contas identificadas; nenhuma alteração de esquema é necessária.
- Manter `sftp_ume_pode`, `sftp_ume_aplicar` e `sftp_ume_vincular_existentes` restritos como estão.
