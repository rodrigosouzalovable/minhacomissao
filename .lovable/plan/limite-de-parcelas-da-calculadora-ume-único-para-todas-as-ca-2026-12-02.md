# Limite de parcelas da calculadora UME único para todas as caixas

## Como está hoje
Cada caixa de mensagens tem o seu próprio limite (até 18x). Quem administra uma caixa só muda o limite dela, e o limite da PADRÃO só pode ser mudado pelo administrador do sistema.

## Como vai ficar
- Um único "Máximo de parcelas" vale para a calculadora UME em todas as caixas do Inbox Meta e também na Calculadora UME avulsa.
- Podem alterar: Rodrigo Ribeiro de Souza, Bruno Sá e Thiago Nogueira (os administradores de caixas). Os demais atendentes só veem "Parcelamento liberado: até Nx".
- Ao salvar, o novo limite passa a valer na hora para todas as caixas, e o aviso de confirmação diz isso ("vale para todas as caixas").
- O limite continua entre 1x e 18x. Até alguém alterar, fica em 18x.
- Cada alteração registra quem mudou e quando.

## Detalhes técnicos
- Tabela `ume_teto_parcelas_caixa`: passar a usar uma linha única (`caixa = 'global'`); limites antigos por caixa deixam de ser lidos (não são apagados).
- Nova função de permissão `pode_gerir_teto_ume_global(uid)`: verdadeira para admin do sistema ou administrador de alguma caixa do Inbox Meta; políticas de insert/update passam a usá-la para a linha `global`. Leitura segue para toda a equipe.
- `ConsultaUmeDialog.tsx`: ler/gravar sempre `'global'`; texto "Máximo de parcelas (todas as caixas)".
- `InboxMeta.tsx` e `CalculadoraAtendimento.tsx`: `podeDefinirTeto` = admin ou administrador de qualquer caixa.
- Sem novo custo: uma leitura ao abrir a calculadora, sem atualização periódica.
