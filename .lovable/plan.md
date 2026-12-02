# Confirmação do portal: 3144 primeiro, depois só números GREEN e sem pendência de pagamento

## O que foi encontrado
- A confirmação da Carla (02/12, 12h40) saiu pelo SOUZA 62 8279-2116 e a Meta recusou com "Business eligibility payment issue" (pendência de pagamento).
- O 3144 é sempre tentado primeiro, mas hoje ele também está sendo recusado pela Meta pelo mesmo motivo (pagamento). Hoje 25 confirmações falharam, quase todas por isso.
- A troca de número já existe, mas tem 3 falhas:
  1. A recusa por pagamento chega depois (pelo aviso da Meta), e o sistema só refaz a tentativa **uma vez** por mensagem.
  2. Ao escolher o próximo número, ele não olha se aquele número/conta teve recusa por pagamento recente — por isso cai várias vezes no SOUZA 62 8279-2116, que está com a mesma pendência.
  3. Números que já falaram com o cliente ganham prioridade mesmo sem estar GREEN (ex.: envios por números YELLOW hoje).

## O que será feito
1. **Ordem de escolha**: 3144 primeiro (se não tiver recusa recente por pagamento) → qualquer número próprio do admin GREEN, conectado, ativo e sem problema de pagamento. Números YELLOW/RED, em quarentena, de parceiros Meta ou com recusa por pagamento nas últimas 24h ficam de fora — inclusive os da mesma conta Meta de um número que acabou de ser recusado por pagamento.
2. **Refazer sempre que a Meta recusar**: cada recusa posterior (pagamento ou mensagem não entregue) dispara nova tentativa por outro número, até 6 tentativas no total, sem repetir números já tentados.
3. **Aviso ao admin** só quando acabarem as opções, como hoje (pela 9590).
4. **Reenvio dos que ficaram sem confirmação hoje** (Carla e os demais com falha nas últimas 48h sem nenhuma confirmação entregue), usando a nova regra — uma única vez por cliente.

## Detalhes técnicos
- `_shared/portal-confirmacao-cliente.ts`: em `candidatas`, buscar instâncias com `meta_whatsapp_mensagens.status_envio='erro'` e `erro ~* 'payment|131042|141006'` nas últimas 24h e excluir essas e as de mesmo `waba_id`; excluir donos `parceiro_meta`, `quarentena_ate` futura e `pausa_automatica_motivo` de pagamento.
- `_shared/portal-confirmacao-rules.ts`: peso "recente" passa a exigir GREEN; principal só se não estiver em `bloqueadasPagamento`; `MAX_TENTATIVAS_CONFIRMACAO = 6`. Testes Deno novos para: 3144 bloqueado pula; recente YELLOW não é escolhido; mesmo WABA do recusado excluído.
- `reenviarConfirmacaoAposFalha`: trocar a trava `portal_reenvio_feito` por trava por mensagem (cada mensagem refaz uma vez, a cadeia segue pelo `estado.tentativa`).
- Script único de reenvio para os casos sem entrega; deploy das funções que importam o módulo (webhook Meta, portal-efetivar-acordo, send-whatsapp-meta-text).
- Sem novos crons nem polling: custo não aumenta.
