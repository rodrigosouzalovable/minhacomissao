# IAGO enviar proposta ao tocar em Falar com atendente

## Resultado esperado
- Quando o cliente tocar no botão exato **FALAR COM ATENDENTE** e a conversa estiver sob atendimento do IAGO, substituir a saudação genérica atual pela proposta de negociação, sempre que os dados reais estiverem disponíveis.
- Usar o mesmo formato da segunda imagem e da calculadora do Inbox: identificação do atendente, saudação com o primeiro nome, débito total, valor à vista, opções parceladas e a pergunta **“Qual opção fica melhor para você?”**.
- Assinar a mensagem como **Atendente IAGO**, sem usar o nome de um funcionário humano.

## Formato da mensagem
```text
*Atendente IAGO:*

Olá, <primeiro nome>! Localizei seu débito no valor total de <total>.

💵 *À vista:* <valor à vista>

📄 *Parcelado:*
• <quantidade>x de <valor da parcela>

Qual opção fica melhor para você?
```
- Preencher todos os valores e parcelas com a proposta ativa da conversa ou com o cálculo já existente do IAGO.
- Manter a proposta anteriormente enviada como prioridade quando ela existir, sem recalcular ou trocar suas condições.
- Não mostrar parcelas abaixo do mínimo permitido nem criar opções diferentes das já autorizadas para UME, ODRES CRED ou demais credores.
- Não alterar descontos, teto de 18x, acréscimo de 10%, vencimentos, emissão de PIX ou fechamento automático.

## Limites e proteções
- Aplicar somente ao botão exato **FALAR COM ATENDENTE** na caixa PADRÃO e depois das verificações atuais que confirmam que a conversa é do IAGO.
- Pedidos digitados como “quero falar com um atendente” continuarão sendo transferidos para uma pessoa; essa regra não será confundida com o clique no botão.
- Se houver atendente humano responsável, mensagem humana recente ou outra condição que hoje silencia o IAGO, nenhuma proposta automática será enviada.
- Se não houver CPF ou proposta anterior confiável, o IAGO seguirá a identificação atual; não inventará nome, dívida ou condições.
- Se houver mais de um cadastro para o telefone, a confirmação de identidade continuará obrigatória antes de revelar valores.
- Clientes com acordo ativo, número errado, recusa, opt-out e demais exceções manterão o tratamento atual.
- Evitar reenvio da mesma proposta em repetições do webhook ou cliques repetidos, preservando o histórico e o estado da negociação.

## Detalhes técnicos
- Em `supabase/functions/iago-atendimento/index.ts`, retirar o retorno antecipado que hoje envia somente `SAUDACAO_BOTAO_ATENDENTE` e encerra o processamento do botão.
- Direcionar esse clique para a etapa já existente de identificação e obtenção da proposta, registrando o novo estado para impedir duplicidade.
- Criar um formatador puro no backend para reproduzir o texto da calculadora de `ConsultaUmeDialog`, sem depender da IA para redigir valores ou parcelas.
- Reutilizar `propostaPrevia`, `propostaDaUme`, `calcularProposta` e as proteções atuais; nenhuma tabela, campo, política de acesso ou agendamento será criado.
- Manter a calculadora manual e o prefixo de atendente humano do Inbox inalterados.

## Impacto e custo
- Não haverá novos agendamentos, polling, envios em massa ou chamadas de IA para compor a proposta.
- O clique passará a usar, sob demanda, as consultas de identificação e débito que o IAGO já utiliza nas demais negociações.

## Verificação
- Testar o formatador com os valores da segunda imagem, conferindo nome, total, à vista, todas as parcelas, moeda e pergunta final.
- Testar proposta anterior preservada, proposta calculada pelo CPF, ausência de parcelamento válido e parcelas abaixo do mínimo.
- Simular o botão com conversa do IAGO e confirmar uma única proposta, sem envio real durante os testes automatizados.
- Confirmar que pedido digitado de humano ainda transfere, que outro atendente impede a resposta e que CPF ausente não gera valores fictícios.
- Executar os testes do IAGO, verificar a compilação e revisar os registros da função após a implantação.
