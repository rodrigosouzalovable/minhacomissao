# Voltar o parcelamento UME e ODRES CRED para até 18x

## O que muda
- Portal de negociação: UME e ODRES CRED voltam a permitir até 18x. Continua o botão de WhatsApp para contraproposta.
- Campanhas diárias (UME e ODRES): as mensagens voltam a oferecer até 18x, com à vista e até cinco opções de parcelas quando der.
- Calculadora UME (Inbox e a tela avulsa): propostas e acordos até 18x. O teto global por caixa continua valendo e pode ser ajustado até 18.
- IAGO: fecha acordos até 18x.
- Lote extra ODRES de hoje (17h30): sai com o texto de até 18x. Campanhas que já estão no ar não mudam.
- Regras de sempre: à vista pelo valor principal, parcelado com +10%, parcela mínima de R$ 100 e no máximo 18x. Novo Mundo não muda.

## Detalhes técnicos
- Teto de 10 → 18 em `src/lib/propostaSftp.ts`, `src/lib/umePropostaModelo.ts`, `src/lib/portalNegotiation.ts`, `PortalWalletSection.tsx`, `ConsultaUmeDialog.tsx`, `_shared/oferta-carteira.ts`, `_shared/ume-desconto.ts`, `_shared/iago-acordo-auto.ts`, `portal-efetivar-acordo` (o servidor recusa acima de 18x).
- Opções de parcelas: à vista + até cinco opções espalhadas até o teto possível, por exemplo 2/4/6/10/18x.
- Atualizar os testes afetados com 18x e rodá-los.
- Publicar as funções `carteira-sftp-auto`, `iago-atendimento`, `portal-efetivar-acordo` e as que usam `ume-desconto` antes das 17h30 BRT.
- Atualizar a memória "Teto 10x UME/ODRES" para 18x e a regra em `supabase/functions/AGENTS.md`.
