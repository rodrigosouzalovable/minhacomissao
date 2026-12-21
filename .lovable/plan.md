# Corrigir o nome e completar as opções de negociação do Iago

## Objetivo
Usar o nome correto do cliente e apresentar à vista mais até cinco opções válidas de parcelamento. Quando o valor permitir 10x, mostrar 2x, 4x, 6x, 8x e 10x.

## Causas confirmadas
- Na conversa do CPF mostrado, “Falar Com Atendente” está salvo como nome do contato e nome informado no estado do Iago.
- A extração atual aceita mensagens curtas de até três palavras como nome e não exclui esse rótulo de botão.
- A campanha anterior saúda “Natalia”. Rodrigo enviou depois uma proposta com “Natália”; a cliente já está em espera de atendimento humano. A correção não deve reenviar mensagens nem tomar essa conversa de Rodrigo.
- A campanha antiga oferece 4x, 7x, 11x, 14x e 18x. A seleção do Iago remove opções acima de 10x e preserva as restantes, ficando apenas 4x e 7x.
- Há cálculo autorizado com teto 10x e parcela mínima de R$100, mas o completamento atual da proposta anterior apenas tenta acrescentar 10x e depende da compatibilidade dos valores antigos.

## Alterações
### 1. Nome confiável
- Excluir rótulos de botões e comandos da extração de nomes, validação de perfil e leitura de saudações, nos caminhos que compartilham essas funções.
- Desconsiderar nomes inválidos já salvos ao montar a resposta. Usar cadastro/consulta confiável ou saudação válida da campanha; se não houver evidência segura, usar “Olá!” sem nome.
- Corrigir somente o nome e o campo de nome informado comprovadamente contaminados desta conversa, com base no histórico da Natália. Não alterar CPF, etiqueta, valores, etapa, mensagens anteriores ou espera humana.

### 2. Cinco opções válidas
- Para novas propostas UME/Odres do Iago, calcular a partir do principal autorizado, usando a mesma regra financeira já aplicada no fechamento, e não só filtrar a lista da campanha antiga.
- Se 10x for permitido pelo valor, oferecer 2x, 4x, 6x, 8x e 10x, além do valor à vista.
- Se o teto elegível for menor, distribuir até cinco opções distintas dentro do limite, incluindo a maior quantidade permitida. Não oferecer parcela abaixo de R$100 nem inventar opções apenas para completar cinco.
- Preservar o total autorizado e o tratamento dos centavos; quando a última parcela diferir, informar essa diferença para que a oferta e o resumo final sejam coerentes.
- Na proposta anterior incompatível, consultar o valor oficial pelo caminho existente, sem reaproveitar o preço antigo como se estivesse confirmado. Se não houver dado seguro, manter a conferência humana em vez de inventar valores.
- Aplicar a seleção tanto à proposta do botão/intenção de negociar quanto às opções enviadas ao modelo e às retomadas de proposta afetadas.

## O que não muda
- A calculadora assistida, campanhas e portal mantêm suas regras próprias; esta mudança é do atendimento do Iago.
- Teto do Iago de 10x, prazo interno de dez dias para primeira parcela, resumo e confirmação antes de formalizar.
- Autorizações por caixa, pausa após resposta humana, opt-out, contatos errados, janela Meta, não lidas e deduplicação.
- Sem novo agendamento, consulta recorrente ou troca de modelo de IA. Consultas oficiais somente quando necessárias pelo fluxo existente.
- Sem mensagem, acordo ou cobrança real de teste para Natália ou outros clientes.

## Detalhes técnicos
- Ajustar validadores de nome em `_shared/iago.ts` e a resolução em `iago-atendimento/index.ts`.
- Compartilhar uma seleção pura de até cinco opções no fluxo do Iago, baseada no cálculo de `planoAcordoIago`, com utilização em `negociacao-condicao.ts` e `iago-proposta-atendente.ts`.
- Verificar os caminhos de consulta/proposta antiga no atendimento para atualizar valores somente com evidência oficial e credor correto.
- Acrescentar testes junto aos testes existentes de nomes, propostas e negociação, sem alterar regras financeiras dos outros produtos.

## Validação
- “FALAR COM ATENDENTE” não é nome, inclusive já salvo; a saudação válida de Natalia/Natália é recuperada e ausência de nome não gera apelido inventado.
- Principal que permite 10x produz exatamente 2/4/6/8/10x; tetos menores respeitam R$100, não repetem opções e incluem a maior quantidade elegível.
- Oferta antiga 4/7/11/14/18x não deixa a nova proposta restrita a 4x e 7x; valores incompatíveis não são usados sem confirmação oficial.
- Testar centavos, confirmação final, valores ausentes e manutenção da espera humana.
- Executar os testes e verificações de compilação, conferir os campos corrigidos e publicar somente as rotinas alteradas.
