# Confirmação pelo 0202 para acordos à vista ou com parcela acima de R$ 300

## O que muda
Quando o cliente fecha um acordo pelo portal (UME ou Odres Cred), a mensagem de confirmação sai **somente pelo número não oficial 62 98181-0202** se:
- a negociação for **à vista**, qualquer que seja o valor; ou
- a parcela for **acima de R$ 300,00** (R$ 300,00 exatos não entram).

Nesses casos o sistema **não usa número oficial da Meta como reserva**. Se o 0202 estiver desconectado ou o envio falhar, o aviso ao admin mostra "Confirmação NÃO enviada ao cliente — enviar manualmente", como já acontece no fim de semana e depois das 17h.

## O que continua igual
- Acordos parcelados com parcela de até R$ 300,00 seguem as regras atuais: depois das 17h tudo pelo 0202; fim de semana Odres só pelo 0202; nos demais horários a divisão Odres 50/50 com reserva Meta, e UME pela Meta.
- Texto da confirmação, PIX/boleto em mensagem separada, aviso ao admin e lançamento em Meus Acordos não mudam.
- Acordos fechados pelo IAGO continuam com a confirmação dentro da própria conversa.

## Como verificar
- Testes da regra: à vista R$ 150 → 0202; 6x de R$ 300,01 → 0202; 6x de R$ 300,00 → regra atual; à vista em dia útil antes das 17h, UME e Odres → 0202 sem reserva Meta.
- Nenhuma mensagem real enviada durante os testes; o 0202 está hoje cadastrado e ativo.

## Detalhes técnicos
- `_shared/odres-0202.ts`: nova função pura `confirmacaoExclusiva0202({ parcelas, valorParcela })` → `parcelas === 1 || valorParcela > 300`, com testes em `odres-0202_test.ts`.
- `portal-efetivar-acordo/index.ts`: `soPor0202 = apos17 || exclusiva || (credorReal !== 'ume' && ehFimDeSemanaBRT())`, e a condição de envio pelo 0202 passa a incluir `exclusiva` (para UME usa o texto atual da UME, para Odres `textoConfirmacaoOdres`). Comparação com `valores[0]` (parcela regular).
- Deploy de `portal-efetivar-acordo`; atualizar a memória "Confirmações pelo 0202", `supabase/functions/AGENTS.md` e `roadmap.md`.
- Sem novas rotinas, consultas recorrentes ou custo adicional; reduz uso de templates Meta pagos.
