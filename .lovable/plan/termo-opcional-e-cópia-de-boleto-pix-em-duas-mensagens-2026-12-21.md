# Termo opcional e cópia de boleto/PIX em duas mensagens

## Resultado esperado
- Criar e abrir acordos sem exibir automaticamente o termo e sem exigir sua emissão para liberar boleto/PIX.
- Deixar o termo disponível somente na ficha do cliente, como download opcional.
- Após gerar a primeira cobrança, copiar uma mensagem personalizada pronta para colar no Inbox.
- Ao pressionar Enter, enviar primeiro o texto com o boleto e depois o PIX puro, separado.

## O que foi confirmado
- O lançamento pela calculadora possui uma trava de emissão de boleto baseada no termo.
- A ficha do acordo abre automaticamente o diálogo quando o termo está pendente.
- O Inbox já separa um código PIX identificado do restante do texto e o envia depois, sem assinatura do atendente no código.
- A conversa do Inbox já oferece o botão “Copiar código Pix”.
- O usuário escolheu manter duas mensagens de texto, sem preparar um novo modelo de pagamento aprovado pela Meta. No WhatsApp do cliente, o botão depende do reconhecimento do aplicativo; não será prometido como garantido.

## 1. Retirar a obrigatoriedade e a abertura automática do termo
- Remover a abertura automática após criar acordos pela calculadora UME, pelo lançamento do Inbox, pelo Novo Acordo e pelo lançamento administrativo, incluindo o cadastro de acordos de devedores.
- Ao abrir pela lista de Meus acordos ou Acordos da equipe, mostrar a ficha normalmente, sem diálogo de termo pendente.
- Retirar botões, avisos e mensagens de lançamento que condicionem a conclusão ou a emissão de cobrança ao termo.
- Depois de salvar, seguir para o destino normal do fluxo, sem exigir uma etapa adicional.
- Manter “Baixar termo em PDF” na ficha como ação voluntária. Preservar o conteúdo dos modelos jurídicos e os downloads existentes.
- Não marcar termos históricos como emitidos ou concluídos sem emissão real. O estado de acompanhamento do termo deixa de ser bloqueante; não é necessário apagar histórico nem mudar o esquema apenas para torná-lo opcional.
- Manter confirmação do telefone, aceite das condições, registros oficiais da UME, validação dos valores e vencimentos, permissões e proteção contra efetivação duplicada.

## 2. Adicionar “Copiar mensagem com boleto e PIX”
- Exibir o botão junto aos dados da cobrança retornada após “Gerar boleto e PIX da primeira parcela”, mantendo as cópias individuais existentes.
- Usar exclusivamente os dados reais do acordo e da cobrança emitida: primeiro nome, condições do acordo, valor da primeira parcela, vencimento e link do boleto; usar linha digitável quando não houver link.
- Preservar os links e orientações atuais de cada credor, sem introduzir novos benefícios ou promessas.
- Preparar o texto com saudação, dados da cobrança e boleto, seguido em uma linha própria pelo PIX integral. Não inserir rótulos soltos ou instruções dentro do código.
- Mostrar sucesso somente quando a cópia for confirmada pelo navegador; se falhar, oferecer seleção manual do texto.
- Copiar não envia mensagem, não gera outra cobrança e não baixa pagamento.

## 3. Colar e enviar no Inbox em duas partes
- Reutilizar a separação existente, assegurando que o texto copiado produza exatamente:
  1. Mensagem personalizada com boleto, valor e vencimento.
  2. Código PIX original, sem saudação, assinatura, marcação ou alteração dos seus caracteres e espaços.
- Manter o envio em sequência: a segunda parte só segue após confirmação de sucesso da primeira.
- Se uma parte falhar, informar qual não foi enviada e permitir retomar somente a parte faltante, sem repetir a mensagem já confirmada.
- Preservar Enter para enviar e Shift+Enter para quebra de linha, edição durante envio e proteção contra submissão duplicada.
- Manter o botão de copiar na mensagem PIX do Inbox. Não criar botões de pagamento Meta, modelos novos ou envios fora da janela autorizada.
- Quando a cobrança não tiver PIX, copiar/enviar somente o texto com boleto, sem uma segunda mensagem vazia.

## Testes e validação
- Criar acordo com termo pendente e gerar a cobrança sem abrir o termo, com papel de funcionário e de administrador, usando respostas simuladas.
- Abrir acordo pendente pelas duas listas e confirmar ausência de diálogo automático e disponibilidade do download opcional.
- Baixar um termo voluntariamente e confirmar o arquivo gerado.
- Copiar cobrança, colar no Inbox e pressionar Enter: verificar duas chamadas em ordem e conteúdo exato do PIX, sem mensagens reais aos clientes.
- Testar ausência de PIX, boleto sem link, falha de cópia, falha da primeira mensagem, falha da segunda e retomada sem duplicação.
- Manter testes pequenos das regras alteradas, executar os testes relevantes e verificar compilação e navegador antes de concluir.
- Não criar acordos reais, emitir cobranças reais ou enviar mensagens reais para testar.

## Detalhes técnicos
- Revisar `AcordoUmeApiDialog`, `LancarAcordoConversa`, `NovoAcordo`, `NovoAcordoAdmin`, `AcordoDevedorSection`, `AcordoDetalhe` e os caminhos de edição/retomada relacionados ao termo.
- Remover somente as dependências de formalização obrigatória; manter o gerador PDF e a ação opcional da ficha.
- Centralizar a montagem da mensagem de cobrança em uma função pura, usando os valores oficiais já validados.
- Reutilizar `pixCode.ts`, o envio sequencial em `InboxMeta` e a renderização de `ChatMessage`, com estado da parte faltante quando houver falha.
- Conferir se há validações de servidor relacionadas ao termo antes de remover qualquer uma; preservar todas as demais validações financeiras e de acesso.

## Custos e limites
Sem novos agendamentos, consultas periódicas, uso de IA ou modelos Meta. O fluxo terá duas mensagens por ação de envio escolhida pelo operador, dentro das permissões e da janela existentes.
