# Botão de blacklist nos telefones da ficha COBMAIS

## O que muda
Na ficha do cliente (aba COBMAIS → Telefones), cada número ganha um botão **Blacklist**.
- Ao clicar, aparece uma confirmação ("Este número não receberá mais mensagens. Confirmar?").
- Confirmado, o número vai para a mesma Blacklist já usada pelos disparos e aparece na tela Blacklist com o motivo "Marcado manualmente no COBMAIS", CPF e credor do cliente.
- Números já bloqueados mostram o selo vermelho **Blacklist** no lugar do botão, com opção de desfazer.
- Vale para telefones da carteira e da higienização.

## Detalhes técnicos
- Gravação em `meta_destinatario_supressao` (categoria `blacklist`, sufixo de 8 dígitos, motivo fixo), por uma função segura no banco liberada a admin ou a quem tem a aba `/cobmais` — evita abrir escrita direta na tabela.
- A ficha consulta quais sufixos do cliente já estão suprimidos para exibir o selo.
- Os disparos já respeitam essa tabela; nenhuma rotina nova, sem custo adicional.
- Desfazer remove só a linha criada pelo COBMAIS para aquele sufixo.
- Teste pequeno da regra de sufixo/motivo.
