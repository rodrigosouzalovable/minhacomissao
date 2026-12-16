# Retirar Arquivados do Inbox Meta Oficial

## Resultado esperado
- Substituir as duas fileiras atuais por uma única fileira com **Conversas todas**, **Não lidas** e **Envios de campanha**.
- Devolver as **830.820 conversas atualmente arquivadas** à listagem principal, sem apagar mensagens nem alterar caixa, atendente, etiquetas, fixação ou histórico.
- Preservar a sinalização das **2.755 conversas arquivadas que estão não lidas**: elas também passarão a aparecer em **Não lidas**.
- Manter **Envios de campanha** somente onde esse filtro já é oferecido hoje, sem alterar permissões, caixas personalizadas ou regras de atendimento.

## Mudanças na tela
- Remover a aba **Arquivados** e todo o estado que alterna entre Conversas e Arquivados.
- Fazer **Conversas todas**, **Não lidas** e **Envios de campanha** usarem a mesma navegação, paginação e contagem da visualização escolhida.
- Remover **Arquivar/Desarquivar** do clique direito, da seleção em massa, dos cartões e dos links diretos/pesquisas por telefone.
- Retirar o selo “Arquivada” e as mensagens vazias específicas dessa aba.
- Manter a busca global por telefone encontrando toda conversa autorizada, inclusive fora dos filtros e da primeira página.

## Exclusão e conversas protegidas
- Manter a regra atual: conversa com resposta do cliente não pode ser excluída definitivamente.
- Como não haverá mais arquivamento, uma tentativa de exclusão em massa deixará essas conversas protegidas intactas e avisará quantas foram preservadas.
- Atualizar os avisos que hoje orientam o funcionário a usar “Arquivar”; a permissão de exclusão definitiva continua restrita ao admin e às conversas sem resposta do cliente.

## Arquivamento automático
- Remover o agendamento ativo `meta-inbox-retention-hora`, executado a cada hora.
- Aposentar a função `meta-inbox-retention`, cuja única finalidade é arquivar conversas sem resposta após três dias.
- Não alterar o arquivamento do Inbox UAZAPI nem os atalhos arquivados de mensagens rápidas, que são recursos separados.

## Impacto e custo
- A transferência exigirá **uma atualização única de aproximadamente 830 mil registros**, com carga temporária de banco e notificações em tempo real.
- Não serão criadas consultas periódicas, novos canais em tempo real ou novas rotinas.
- A retirada do agendamento eliminará **24 execuções por dia** da rotina de arquivamento.

## Detalhes técnicos
- Aplicar migração que define `arquivado = false` somente nas linhas atualmente arquivadas de `meta_whatsapp_contatos`; manter a coluna por compatibilidade, sem criar tabelas ou campos.
- Em `src/pages/InboxMeta.tsx`, unificar a navegação em `filtroLeitura`, remover filtros por `arquivado` da lista e da contagem e fazer a busca por etiquetas deixar de filtrar esse campo.
- Em `MetaConversaContextMenu.tsx`, remover propriedades, ícones e ações exclusivamente ligados ao arquivamento.
- Preservar as assinaturas das RPCs existentes para evitar mudanças desnecessárias no banco; a busca por etiquetas deixará de restringir por arquivamento.
- Conferir após a migração que não restam conversas arquivadas e que o total geral e o total de não lidas não foram perdidos.

## Verificação
- Abrir o Inbox Meta no navegador e confirmar que somente os três filtros solicitados aparecem.
- Conferir uma conversa antes arquivada em **Conversas todas** e uma não lida antes arquivada em **Não lidas**.
- Confirmar que o clique direito e a seleção em massa não oferecem mais arquivamento e que conversas protegidas não são excluídas.
- Testar pesquisa por telefone, link direto, paginação, contagem e filtro de campanha sem alterar permissões ou caixas personalizadas.
- Confirmar que o agendamento de retenção foi removido e que nenhuma conversa volta a ser arquivada automaticamente.
