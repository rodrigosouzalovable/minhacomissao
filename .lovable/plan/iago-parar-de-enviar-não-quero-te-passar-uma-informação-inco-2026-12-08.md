# IAGO: parar de enviar "Não quero te passar uma informação incorreta..."

## O que muda
Quando o IAGO tiver dúvida e precisar passar a conversa para uma pessoa da equipe (caixa PADRÃO):
- Ele **não envia mais nenhuma mensagem** ao cliente (a frase "Não quero te passar uma informação incorreta. Vou chamar uma pessoa da nossa equipe para continuar com você." deixa de existir).
- A conversa recebe a etiqueta **"Aguardando Humano"**.
- A conversa recebe a etiqueta do **próximo atendente da fila (rodízio) daquela caixa**, como já acontece hoje nas transferências.
- Exceção que continua valendo: se a negociação foi fechada pelo IAGO, a etiqueta continua sendo a do Rodrigo.

## O que não muda
- Respostas normais do IAGO, desbloqueio de aparelho, recusa da proposta máxima (18x), boletos/PIX e avisos de Novo Mundo.
- A rede de segurança que revisa mensagens sem resposta continua igual; ela não envia essa frase.
- Caixas CERTIFICADO, USA e AQUECIMENTO não mudam.
- Sem custo novo no Lovable Cloud.

## Detalhes técnicos
- `supabase/functions/iago-atendimento/index.ts` (~linha 1499): no bloco `escalouPorDuvida`, definir `mensagens = []` também em `modoCaixaPadrao`; manter o log. O fluxo de escalada já chama `transferirParaHumano`, que aplica `etiquetarAguardandoHumano` + RPC `transferir_iago_para_humano_rodizio` (ou etiqueta Rodrigo se acordo fechado). Confirmar durante a implementação que esse caminho é executado quando não há mensagens a enviar.
- Linha ~1488: remover o filtro residual da frase (fica sem efeito).
- Conferir que nenhum outro ponto (prompt, fallback, `_shared/iago.ts`) gera texto equivalente; ajustar se houver.
- Publicar `iago-atendimento`, registrar a regra em `supabase/functions/AGENTS.md` e atualizar a memória do IAGO.
