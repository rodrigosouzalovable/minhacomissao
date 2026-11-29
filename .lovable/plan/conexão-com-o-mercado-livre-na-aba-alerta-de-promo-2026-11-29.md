# Conexão com o Mercado Livre na aba Alerta de Promo

## O que causou o erro
O Mercado Livre passou a recusar buscas sem chave de aplicativo (erro 403 "forbidden"). Hoje o sistema não tem nenhuma chave salva, então o teste sempre falha.

## O que será feito
1. Novo quadro "Conexão Mercado Livre" dentro da aba **Configuração**, acima de "Grupo e regras":
   - Campos: **Client ID**, **Client Secret** (oculto) e **Redirect URI** (preenchido automaticamente, com botão copiar, para você colar no cadastro do app no Mercado Livre).
   - Botão **Salvar chaves**. Depois de salvo, o segredo nunca volta a aparecer na tela; só mostra "Chave salva ✓" e a data.
   - Botão **Conectar conta Mercado Livre**: abre o login do Mercado Livre, você autoriza e volta para a aba já conectado.
   - Indicador de status: Sem chaves / Chaves salvas / Conectado (com validade do acesso) e botão **Desconectar**.
2. O botão "Testar Mercado Livre" passa a mostrar uma mensagem clara: "Falta salvar as chaves" ou "Falta conectar a conta", em vez do erro técnico.
3. Enquanto o Mercado Livre não liberar seu app, a opção de colar o link do produto e postar continua funcionando.

## Detalhes técnicos
- Credenciais ficam na tabela `alerta_promo_ml_token` (service-only, sem acesso pelo navegador), novas colunas `client_id`, `client_secret`, `redirect_uri`. Gravação só pela função `alerta-promo`, ação `salvar_credenciais`, que valida JWT + papel admin e Zod.
- Nova ação `oauth_callback`: troca o `code` por access/refresh token e grava; a página trata `?code=` na volta e chama a função.
- `obterToken` lê primeiro a tabela, depois os secrets `ML_CLIENT_ID/ML_CLIENT_SECRET` como fallback.
- Ação `status` retorna apenas booleanos/datas, nunca valores.
- Sem novo cron ou polling: custo não muda.
