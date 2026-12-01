# COBMAIS: total de clientes por credor

## Situação atual (verificado)
- A aba COBMAIS já lê direto da carteira alimentada pelo SFTP. A atualização diária já roda sozinha: o arquivo da UME chega por volta de 12h e o da Odres por volta de 13h30 (BRT), e foi aplicado todos os dias (28, 29 e 30/11).
- Hoje a carteira tem **28.285 CPFs da UME** e **51.518 CPFs da Odres Cred**, num total de **79.803**.
- Não precisa de nenhuma rotina nova. Quando chega um arquivo novo, os números da aba mudam sozinhos.

## O que muda na tela
No topo da aba COBMAIS, acima da pesquisa, entra uma faixa com três cartões lado a lado:

```text
[ UME  28.285 CPFs ] [ ODRES CRED  51.518 CPFs ] [ TOTAL  79.803 CPFs ]
        Atualizado com o arquivo SFTP de 30/11/2026
```

- Cada cartão mostra a quantidade de CPFs do credor. O último mostra a soma dos dois.
- Embaixo aparece a data do último arquivo recebido, para mostrar que os dados estão em dia.
- Os cartões aparecem para todos que têm a aba liberada, inclusive os operadores.

## Detalhes técnicos
- Nova função `cobmais_resumo()`, SECURITY DEFINER, com a mesma regra de acesso de `cobmais_pode_acessar()`. Ela conta `ume_carteira_clientes` por carteira (201845262 é a UME, 217490215 é a Odres) e devolve também o `max(data_lote)`.
- Na página `Cobmais.tsx`, a consulta é feita com `useQuery` e `staleTime` de 30 minutos, sem atualização automática. Ou seja, nenhuma rotina, polling ou custo recorrente novo.
- A contagem leva cerca de 50 ms nas 80 mil linhas.
