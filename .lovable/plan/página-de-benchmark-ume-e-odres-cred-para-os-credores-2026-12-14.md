# Página de benchmark UME e ODRES CRED para os credores

## O que você vai ter
Uma página bonita e interativa, com o mesmo conteúdo do PDF de 4 páginas, que você divulga por um link. Quem recebe o link vê só a apresentação, sem acessar o resto do sistema.

## Conteúdo da página
1. **Capa:** logo MEUS ACORDOS / Souza & Ribeiro, período coberto (UME desde 05/2026, ODRES desde 10/2026) e data de atualização.
2. **Números principais:** acordos fechados, valor negociado, valor recebido, ticket médio e % de acordos com pagamento, com contagem animada.
3. **Funil interativo:** acionamento → entrega → contato com o cliente (CPC) → acordo → recebimento, com o percentual de cada etapa. Botões para ver Total, UME ou ODRES CRED.
4. **Evolução mês a mês:** gráficos de recebido, acordos e valor negociado, com detalhes ao passar o mouse e filtro por credor.
5. **Tabela mensal por credor:** acordos, negociado, recebido e recebido acumulado.
6. **Perfil dos acordos:** à vista x parcelado e ticket médio por credor.
7. **Ações em andamento:** higienização da base, repescagem de 1ª parcela, Score Alto.
8. **Metodologia:** de onde vem cada número, com as mesmas ressalvas do PDF.

Sem nomes, CPFs, telefones ou dados de clientes ou atendentes: só números totais.

## Como compartilhar
- Uma tela no admin para gerar o link, copiar e desativar quando quiser.
- O link abre a página sem login, mas só funciona enquanto estiver ativo.

## Atualização dos números
Os números são calculados na hora em que a página abre. Não tem rotina automática nem atualização contínua, então não tem custo fixo novo, só uma consulta leve por visita.

## Detalhes técnicos
- Nova rota pública `/benchmark/:token`, fora do layout autenticado, com design próprio (fundo escuro, destaques em degradê, cartões, recharts, animações de entrada).
- Tabela `benchmark_links` (token aleatório, ativo, criado_por, criado_em, ultimo_acesso), com RLS só para admin.
- Função SECURITY DEFINER `benchmark_publico(p_token)` que valida o token ativo e devolve só agregados (totais, funil por credor, séries mensais) de `acordos`, `pagamentos`, `envio_meta_job` e `meta_whatsapp_mensagens`, usando a mesma lógica do PDF. Liberada para `anon` e sem nenhuma linha individual.
- Cache no navegador com staleTime alto, sem polling.
- Gerenciamento de links em uma seção nova na área de admin.
- Regra no AGENTS.md: a página pública de benchmark só lê agregados pelo RPC validado por token.

## Ideias opcionais
- Botão "Baixar PDF" na própria página.
- Link com validade automática (ex.: 30 dias).
