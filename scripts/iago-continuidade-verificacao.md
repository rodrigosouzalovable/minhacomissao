# IAGO — continuidade da negociação e PIX (16/12/2026)

## Regra
A data escolhida pelo cliente deve continuar valendo na mesma negociação; a escolha de parcelas não é uma data. Só formalizar após confirmação das condições e vínculo CPF+telefone autorizado. Se não puder concluir, explicar ao cliente e encaminhar, sem prometer PIX nem repetir operações financeiras incertas. Preservar boletos/acordos já enviados e atendimento humano.

## Caminhos lidos nesta verificação
- `iago-atendimento/index.ts`: leitura do histórico, opção numérica, identidade, decisão e fechamento. Corrigidos: perda de data entre perguntas, proposta do histórico após identidade bloqueada e encaminhamento financeiro silencioso.
- `iago-atendimento/negociacao-data.ts`: confirmação e D+10. Agora recupera somente datas do cliente na negociação do dia, invalida após humano/campanha/encerramento/recusa e separa parcelas de dia isolado.
- `iago-atendimento/pix-data.ts`: PIX de parcela existente mantém seu turno e sua regra própria, sem impor D+10 aos acordos existentes. Datas compactas válidas agora são reconhecidas. Leitura e emissão ordenadas foram lidas.
- `_shared/iago-acordo-auto.ts`: valida plano, identidade e última confirmação antes do POST; passa vencimento escolhido à UME. Mantido, sem tentativas automáticas adicionais.
- `_shared/ume-cobranca.ts`: boleto de acordo ou parcela original conserva vencimento passado pelo chamador. Mantido.
- `iago-followup-tick/index.ts`: varredura delega ao atendimento; retomada direta tinha possibilidade de reaproveitar proposta sem identidade. Acrescentada conferência conservadora para cobrança PADRÃO; não emite acordo nem PIX.
- `meta-whatsapp-webhook/index.ts`: encaminha texto e identificação da entrada ao mesmo atendimento. Mantido.
- `whatsapp-chatbot/index.ts`: o caminho IAGO do espelho UAZAPI encaminha texto e entrada ao mesmo atendimento; fluxos legados fora desse caminho não foram modificados.
- `_shared/espelho-inbox-meta.ts`: grava entradas e atribui a conversa; não decide datas nem fecha acordos. Mantido.
- `src/pages/InboxMeta.tsx`: apresenta histórico e os controles de consulta manual; não formaliza pelo “Sim” do cliente. Mantido, as duas conversas foram abertas no navegador.
- `ConsultaUmeDialog.tsx` e `AcordoUmeApiDialog.tsx`: caminhos manuais passam data/conversa ao servidor e exibem recusas; acordo manual exige confirmação própria. Mantidos, sem aplicar a regra automática D+10 a condições manuais distintas.
- `ume-boleto/index.ts`: identidade de conversa e resultado da geração conferidos; recusas retornam mensagem, sem promessa de envio. Mantido.
- `portal-efetivar-acordo/index.ts`: caminho separado com data explícita D+10, telefone autorizado e resposta de recusa. Mantido, sem alterar condições do portal.
- Funções publicadas `iago_claim_message`, `iago_finish_message`, `iago_reservar_boleto_diario`: definições consultadas; reservas e deduplicação mantidas.

## Evidência dos casos
- Primeiro: IAGO reconheceu 19/12, perdeu a data após perguntar a opção, não reconheceu 191226 e encaminhou sem PIX; boleto humano enviado depois foi preservado.
- Segundo: telefone da conversa diverge da carteira e da consulta oficial armazenada; identidade não estava confirmada. “9” virou dia indevido, depois “Sim” levou a encaminhamento sem saída e sem POST financeiro no período consultado.
- Durante a verificação, Rodrigo enviou boleto também na segunda conversa às 18h32 BRT. Nenhum dos casos foi retomado para emissão ou alteração financeira.

## Checagens
- 73 testes Deno de negociação, PIX e fechamento passaram.
- 20 testes Deno de identidade, plantão e origem humana passaram.
- 66 testes Vitest de segurança, autorização e credor/turnos passaram.
- `deno check` do atendimento e follow-up passou; log da compilação indica build OK.
- Duas funções publicadas: iago-atendimento e iago-followup-tick.
- Inbox real conferido em 1280x1800: os dois boletos humanos permanecem no histórico.
- Requisição à função publicada com a sessão autorizada do admin: ambos retornaram HTTP 200, `skipped: entrada já atendida por humano`; nenhum envio ou financeiro foi acionado.
- Ferramenta HTTP com a sessão injetada do preview retornou 401; a conferência foi refeita com a sessão autorizada restaurada, sem mudar permissões.
- Nenhum acordo ou PIX real foi criado pelos testes. O comportamento de sucesso da API financeira foi simulado; a próxima emissão real depende de cliente com identidade autorizada e confirmação válida.
