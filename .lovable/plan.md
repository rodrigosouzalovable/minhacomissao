# Portal sem Novo Mundo, novo endereço /ume e telefone com 9

## O que muda para o cliente
- Página principal passa a falar só da **UME**: título "UME.", só a logo da UME, benefícios, "Quem somos" e dúvidas frequentes sem citar a Novo Mundo.
- A consulta de CPF deixa de mostrar dívidas e acordos da Novo Mundo.
- Novo endereço: **meusacordos.com.br/ume**. Quem abrir o link antigo **/novomundo** (ou só meusacordos.com.br) é levado automaticamente para /ume, para não quebrar links já enviados.
- Telefone do topo e dos contatos do portal: **(62) 98269-0775** (o número do WhatsApp já tinha o 9; muda só como aparece).
- Portal da Odres Cred (/odrescred) continua igual.

## Detalhes técnicos
- `src/lib/portalEscopo.ts`: `ESCOPO_PRINCIPAL = { slug: 'ume', credores: ['ume'], nomes: 'UME' }`; `CREDORES_CONSULTA` sem `novo_mundo`; `portalEscopo` aceita `ume`/`novomundo`.
- `src/App.tsx`: `/` e `/novomundo` → `<Navigate to="/ume" replace />` (antes da rota `/:creditor`).
- `PortalConsulta.tsx` / `ConsultaResultado.tsx`: manter `novomundo` na lista aceita só por compatibilidade, redirecionando para `ume`; `/consulta/novomundo/:cpf` → `/consulta/ume/:cpf`.
- `PublicPortalHome.tsx`: textos dos FAQs/benefícios só UME ("Consulte sua dívida UME pelo seu CPF").
- `PortalShell` (`PortalBrands`): mostrar apenas as logos dos credores do escopo (já filtra por `escopo.credores`; conferir).
- `credorConfig.ts` e `contatoPorDominio.ts`: `phoneDisplay: '(62) 98269-0775'`.
- Painéis internos (Comitê Novo Mundo, dashboard do credor) não mudam.
- Conferir no navegador /ume, /novomundo e uma consulta de CPF.
