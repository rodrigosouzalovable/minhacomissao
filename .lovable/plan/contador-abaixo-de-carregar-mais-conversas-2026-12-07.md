# Contador abaixo de "Carregar mais conversas"

## O que muda
No Inbox Meta Oficial, logo abaixo do botão "Carregar mais conversas", aparece um texto pequeno e discreto, por exemplo:

```text
[ Carregar mais conversas ]
   40 de 256 conversas carregadas
```

- O primeiro número é quantas conversas já aparecem na lista.
- O segundo é o total da mesma visualização (caixa, aba e filtros atuais), não apenas a bolinha vermelha.
- Na aba "Não lidas" da caixa PADRÃO, o total bate com a bolinha vermelha.
- Enquanto o total estiver sendo calculado, mostra só "40 conversas carregadas".

## Detalhes técnicos
- Arquivo: `src/pages/InboxMeta.tsx`, bloco do botão (linha ~2678).
- Total obtido com uma contagem leve (`count: 'exact', head: true`) usando os mesmos filtros da lista, feita só ao trocar caixa/aba/filtro — sem polling, sem custo extra relevante.
- Quando a contagem global por telefone ou por etiqueta não permitir total exato, exibir apenas a quantidade carregada.
