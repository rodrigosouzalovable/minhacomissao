# Trocar operador direto no card (Acordos da Equipe)

## O que muda
- No card de cada cliente em **Acordos da Equipe**, o nome do operador (ex.: "RODRIGO RIBEIRO DE SOUZA") vira um seletor, **somente para administradores**.
- Ao escolher outro operador, aparece uma confirmação: "Transferir o acordo de VITORIA CRISTINA DE SOUSA de Rodrigo para Anna Flavia?".
- Confirmado, o card atualiza na hora com o novo nome, sem abrir o acordo.
- Para atendentes e gestores, o nome continua só como texto, como hoje.

## Regras
- A comissão e as parcelas passam a contar para o novo operador, igual à transferência que já existe hoje em "Transferir Acordos".
- A troca fica registrada (quem trocou, de quem para quem, quando).
- O servidor confere que quem está trocando é admin, mesmo que alguém tente burlar a tela.

## Detalhes técnicos
- `src/pages/EquipeAcordos.tsx`: no card, `Select` com os membros da equipe (mesma lista do filtro "Todos os funcionários"), visível só quando o usuário tem papel admin; demais veem o texto atual. Atualização otimista do `funcionario_nome`/`user_id` no estado local.
- Nova função no banco `alterar_operador_acordo(p_acordo_id, p_novo_user_id)` (security definer): valida `has_role(auth.uid(),'admin')`, valida que o novo operador é usuário da equipe, atualiza `acordos.user_id` e grava auditoria.
- Teste da regra: não-admin recebe erro; admin consegue trocar.
- Sem custo extra (sem polling ou cron).
