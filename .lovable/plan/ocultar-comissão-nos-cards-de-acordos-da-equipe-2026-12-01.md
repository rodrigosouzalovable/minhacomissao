# Ocultar "Comissão" nos cards de Acordos da Equipe

Na aba Acordos da Equipe, o canto direito de cada card de acordo mostra "Comissão: R$ ...". Essa informação deixa de aparecer para todos os logins, o seu e o dos funcionários.

- O card passa a mostrar só o "Valor Total" no canto direito.
- Os resumos do topo da página, os relatórios e a forma de calcular a comissão continuam iguais.

## Detalhes técnicos
- `src/pages/EquipeAcordos.tsx` (linhas ~1126-1129): remover o bloco `<div className="text-right">` que mostra o rótulo "Comissão" e `formatarMoeda(acordo.comissao_total)`.
- Não há mudanças nos dados nem no backend.
