# IAGO sempre responde e interpreta respostas curtas da proposta

## O que aconteceu com o Helder (confirmado)
- O Helder existe em duas caixas: na PADRÃO (etiqueta do IAGO) e em outra caixa, onde está com a etiqueta **Rebeca Amaral** (equipe de parceiro).
- O IAGO tem uma trava: se o mesmo telefone tiver atendente humano em **qualquer** caixa, ele fica calado. Por isso ele não respondeu o "14" — nem chegou a registrar a conversa.
- Além disso, mesmo sem a trava, um "14" sozinho não era reconhecido como escolha (só "14x", "14 vezes", "14 parcelas").

## O que vai mudar
1. **Trava por caixa, não por telefone**: o IAGO só fica calado quando há atendente humano **na mesma caixa** da conversa. Atendente de outra caixa (ex.: equipe de parceiro) não cala mais o IAGO na PADRÃO.
2. **Número sozinho após a proposta**: se a última proposta enviada listava a opção (ex.: 3x, 6x, 8x, 11x, 14x) e o cliente responde só o número ("14", "14x", "quero 14"), o IAGO entende como a escolha de 14x e segue o fluxo normal ("Você consegue pagar hoje?").
3. **Na dúvida, pergunta**: se o número não bate com nenhuma opção da proposta (ex.: "10", "5", "1.333"), ou a resposta for ambígua, o IAGO pergunta em uma frase curta, por exemplo: "Só pra confirmar: você quer parcelar em 14x de R$ 104,75?". Nunca fica sem responder.
4. **Rede de segurança**: quando o IAGO decide não responder uma conversa que tem a etiqueta dele, o motivo fica registrado para conferência, em vez de silêncio sem rastro.
5. **Recuperar o Helder agora**: reprocessar a última mensagem dele para o IAGO confirmar os 14x (janela de 24h ainda aberta).

Regras de negociação continuam as mesmas (à vista pelo principal, parcelado +10%, mínimo R$100, até 18x). Sem novo cron nem custo extra de Lovable Cloud.

## Detalhes técnicos
- `_shared/iago.ts › temAtendenteHumanoNoTelefone`: filtrar contatos irmãos pela mesma `folder_id` (null = PADRÃO) antes de checar etiquetas.
- `_shared/iago.ts`: nova função pura `escolhaPorNumeroDaProposta(texto, opcoesOfertadas)`; opções extraídas da última mensagem enviada (template com "Nx de R$") ou de `estado.contexto`. Usada em `iago-atendimento/index.ts` junto de `detectarEscolha` (linha ~1280). Número fora das opções → resposta de confirmação fixa (sem chamada de IA).
- Instrução no prompt: resposta numérica/ambígua após proposta → confirmar escolha com pergunta curta, escalar=false.
- Log `[IAGO] silenciado` com motivo nos retornos `skipped` quando a etiqueta é do IAGO.
- Testes em `_shared` para: "14" com opções [3,6,8,11,14] → 14x; "10" → pedir confirmação; "14x" continua funcionando; trava ignora atendente de outra caixa.
- Deploy de `iago-atendimento`; reinvocar para o contato `81ca9643…`.
