# Fazer as conversas voltarem a aparecer no Inbox Meta

## O que está acontecendo
Abri o Inbox Meta com o seu login e vi o mesmo que no seu print: "Nenhuma conversa." A busca da lista está demorando demais e o banco cancela a consulta, com o erro "canceling statement due to statement timeout". Isso acontece em toda tentativa.

A causa veio da retirada da aba Arquivados. Os atalhos de busca rápida da tabela de conversas foram montados com o filtro "não arquivada" como primeira chave. Quando esse filtro saiu, a lista passou a ler mais de 600 mil conversas da caixa PADRÃO para mostrar só as 40 primeiras. Sobraram também 3 conversas ainda marcadas como arquivadas.

O botão de atualizar ao lado de "Padrão" só recarrega a lista de caixas. Quando você já está na PADRÃO, ele não busca as conversas de novo.

## O que vou fazer
1. **Lista rápida de novo**: voltar a usar o filtro "não arquivada" por dentro, em todas as caixas. Hoje ele vale para todas as conversas, então nenhuma fica de fora e a aba Arquivados continua sem existir. A busca volta a usar os atalhos rápidos que já existem.
2. **Devolver as 3 conversas** que ainda estão marcadas como arquivadas, para nenhuma ficar escondida.
3. **Botão de atualizar**: ele vai recarregar as caixas e também as conversas da caixa aberta, com o ícone girando enquanto carrega.
4. **Erro visível**: se a lista não carregar, aparece "Não foi possível carregar as conversas" com o botão "Tentar novamente", em vez de "Nenhuma conversa."

## O que continua igual
Os filtros Conversas todas, Não lidas e Envios de campanha, a pesquisa por telefone, as caixas personalizadas, as não lidas e as prioridades continuam como estão. Nenhuma mensagem é apagada e nenhuma rotina nova é criada.

## Como vou conferir
No navegador de teste, com o seu login:
- abrir a PADRÃO e ver as conversas carregarem;
- trocar entre os três filtros e abrir uma caixa personalizada;
- clicar no botão de atualizar e ver a lista recarregar;
- confirmar que não há mais erros de tempo esgotado.

## Detalhes técnicos
- `src/pages/InboxMeta.tsx` `fetchContatos`: adicionar `.eq('arquivado', false)` na lista base, na contagem `count: 'exact'` e na busca server-side, para casar com `idx_meta_contatos_padrao_respostas_pagina`, `idx_meta_contatos_padrao_sem_entrada` e `idx_meta_wa_contatos_folder_arq_ult`. Ler `error` da lista base e guardar num estado `erroLista`, mostrado no lugar de "Nenhuma conversa.".
- `atualizarCaixas`: chamar `fetchContatos` através de um ref, porque ele é definido depois. Isso força a recarga mesmo quando `currentFolderId` já é `null`.
- `run_sql`: `UPDATE meta_whatsapp_contatos SET arquivado=false WHERE arquivado` (3 linhas). O default da coluna já é `false`.
- Registrar no AGENTS.md a regra: consultas do Inbox Meta mantêm `arquivado=false` porque os índices começam por essa coluna.
