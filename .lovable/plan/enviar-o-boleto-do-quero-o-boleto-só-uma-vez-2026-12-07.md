# Enviar o boleto do "QUERO O BOLETO" só uma vez

## Causa confirmada
Quando o cliente clica em "QUERO O BOLETO", o IAGO responde por um atalho que fica **antes** da trava que impede respostas repetidas. Cada clique chega ao mesmo tempo e cada um gera e envia um boleto novo — por isso o Marcos recebeu vários.

## O que muda
- Para o mesmo cliente (CPF), o IAGO envia o boleto/PIX **uma única vez por dia**, mesmo que ele clique 5, 10 vezes seguidas.
- Cliques repetidos depois do primeiro são ignorados em silêncio (o boleto já está na conversa logo acima).
- No dia seguinte, se o cliente clicar de novo, recebe um boleto atualizado normalmente.
- Se a emissão falhar, a reserva é liberada, para que um novo clique possa tentar de novo.
- Vale para UME e ODRES CRED, e também para o botão "Preciso da segunda via" fora do horário.

## Detalhes técnicos
- Nova tabela `iago_boleto_envio_diario` (chave única: `cpf` + dia BRT), só o servidor tem acesso (RLS sem políticas públicas).
- Nova RPC atômica `iago_reservar_boleto_diario(p_cpf)` com `INSERT ... ON CONFLICT DO NOTHING`, retornando se a reserva foi obtida; e `iago_liberar_boleto_diario(p_cpf)` para falhas.
- Em `supabase/functions/iago-atendimento/index.ts` (bloco do boleto imediato, linha ~158): após resolver o CPF e antes de chamar a UME, reservar; se não conseguir, encerrar com `skipped: 'boleto já enviado hoje'`. Liberar a reserva em qualquer falha (recusa da UME, valor divergente, erro).
- Sem novo cron nem polling; custo adicional desprezível (uma escrita por clique).
- Deploy de `iago-atendimento` e conferência nos logs.
