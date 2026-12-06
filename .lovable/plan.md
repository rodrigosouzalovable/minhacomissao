# Parcelamento até 10x para UME e ODRES CRED (a partir de 07/12)

## O que muda para o cliente
- Mensagens das campanhas (carteira SFTP, Limit, repescagem, recuperação) passam a oferecer à vista + até 5 opções de parcelamento, com no máximo 10x. Ex.: 2x, 4x, 6x, 8x, 10x. Quando o valor não permite (parcela mínima R$100), mostra menos opções.
- IAGO e calculadora UME no Inbox só propõem e fecham até 10x.
- Portal de negociação UME/ODRES: seletor vai até 10x, com aviso "Precisa de outra condição? Fale conosco no WhatsApp para enviar uma contraproposta" e botão que abre o WhatsApp já existente do credor (ODRES → 0202).
- Regras de valor continuam: à vista = principal; parcelado = principal +10%; parcela mínima R$100. Novo Mundo não muda.
- Acordos já fechados acima de 10x continuam como estão.

## Detalhes técnicos
- `supabase/functions/_shared/oferta-carteira.ts`: `MAX_PARCELAS` 18 → 10; `opcoesParcelas` distribui 5 opções até 10.
- `supabase/functions/_shared/iago-acordo-auto.ts`: limite `n > 18` → `n > 10` (motivo `parcelas_acima_10`).
- `supabase/functions/_shared/ume-desconto.ts`: tabela calculada 1/2/4/6/8/10x; completar só até 10.
- `src/lib/umePropostaModelo.ts`, `src/lib/propostaSftp.ts`: máximos 18 → 10; teto global da calculadora (`ume_teto_parcelas_caixa`) limitado a 1x–10x, valor atual acima de 10 tratado como 10.
- `src/lib/portalNegotiation.ts`: `maxParcelas`/`portalInstallments` usam 10 para UME/ODRES (24 Novo Mundo). Revalidar o mesmo teto no servidor em `portal-efetivar-acordo` para recusar >10x.
- Portal (`ConsultaResultado.tsx` / `PortalWalletSection.tsx`): texto e botão de contraproposta reutilizando `useContatoPortal`.
- Ajustar testes existentes e adicionar teste: 10x aceito, 11x recusado; 5 opções ≤10.
- Deploy das funções afetadas; sem novo cron ou custo adicional.
