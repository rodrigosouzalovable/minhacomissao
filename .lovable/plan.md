# Limpeza segura do Inbox Meta após 30 dias

## Objetivo
Excluir automaticamente apenas conversas de campanha sem nenhuma resposta do cliente, paradas há pelo menos 30 dias. Preservar o histórico de atendimento e evitar que campanhas antigas se acumulem.

## Critérios de limpeza
- Contar os 30 dias desde a última mensagem, não desde a criação da conversa. Um novo envio reinicia o prazo.
- Confirmar a ausência de resposta tanto no cadastro da conversa quanto no histórico de mensagens. Qualquer entrada do cliente impede a exclusão.
- Exigir evidência de envio de campanha; ausência de resposta, sozinha, não basta.
- Preservar conversas fixadas, não lidas ou vinculadas a acordos, termos, retornos, chamadas, qualificações ou evidências que precisam permanecer.
- Aplicar inicialmente apenas à operação do administrador proprietário; não alterar conversas de parceiros, como a equipe Thiago Nogueira.
- Não recriar Arquivados e não enviar mensagens durante a limpeza.

## Ordem de execução
1. Conferir os candidatos reais e suas dependências, em leitura, antes de excluir. Apresentar o total elegível após todas as proteções; o número informado anteriormente não é o total definitivo.
2. Implementar uma seleção indexada e uma exclusão transacional em lotes pequenos, com limite de duração e de registros por execução. Revalidar os critérios no momento da exclusão para proteger respostas que chegarem durante a limpeza.
3. Preservar acordos, pagamentos, bloqueios, base de higienização, resultados e custos de campanhas. Se alguma dependência não puder ser preservada com segurança, pular a conversa e registrar o motivo.
4. Fazer a primeira limpeza gradualmente, sem uma exclusão única de centenas de milhares de conversas. Registrar somente totais, duração e falhas, sem copiar todo o conteúdo das mensagens.
5. Agendar uma execução diária às 03h26, horário de Brasília. Cada execução trabalha até seu limite e deixa o restante para a próxima, sem chamadas em cadeia nem verificações permanentes.
6. Validar o Inbox e o botão de atualizar na caixa Padrão e em uma caixa personalizada. A limpeza não será tratada como prova de que o problema da lista vazia foi resolvido: conferir também a versão publicada e possíveis erros de carregamento.

## Custo e efeito esperado
**Alerta de custo Lovable Cloud:** haverá uma execução adicional por dia, aproximadamente 30 por mês, além do trabalho inicial de limpeza. O impacto recorrente esperado é baixo, mas o valor em reais não pode ser determinado sem medição. A primeira limpeza pode consumir mais recursos; os limites por lote evitarão uma operação grande sem controle.

Não haverá custo Meta de envio, pois a rotina não manda mensagens. A remoção permite reaproveitar espaço, mas não garante redução imediata do espaço alocado ou da cobrança de armazenamento. Aprovar o plano autoriza esse trabalho diário limitado e a limpeza definitiva dos registros elegíveis.

## Detalhes técnicos
- As mensagens são relacionadas à conversa por instância e telefone, não por uma chave estrangeira direta para o contato. Verificar a identidade correta e possíveis contatos duplicados antes de apagar mensagens.
- Há dependências com exclusão em cascata, outras que anulam o vínculo e outras que impedem a exclusão. Há também custos vinculados às mensagens com exclusão em cascata: não permitir perda desses registros financeiros.
- Usar uma função PostgreSQL restrita e um agendamento SQL diário; sem nova função HTTP, canal ao vivo ou consultas periódicas no navegador.
- Reutilizar índices adequados e acrescentar somente os necessários após avaliar o plano de consulta. Proteger a execução contra sobreposição e manter uma transação curta por lote.
- Não expor a rotina a usuários comuns nem ampliar permissões existentes.

## Testes e conclusão
- Testar campanha sem resposta com 29 e 30 dias; novo envio reiniciando o prazo; resposta antiga no histórico mesmo sem marcador no contato; conversa fixada ou não lida; vínculo com acordo; conversa de parceiro; preservação de custos; repetição da execução; resposta concorrente.
- Conferir que as conversas protegidas e os dados financeiros continuam intactos após um lote real limitado.
- Medir duração e quantidade removida; confirmar que as três opções do Inbox e a atualização continuam funcionando.
- Entregar os totais da primeira limpeza, o horário diário e os registros preservados por proteção. Não prometer que todo o estoque antigo será eliminado em uma única noite.
