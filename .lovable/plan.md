# Teto de 10 parcelas nas campanhas e no Iago

## Objetivo e vigência
- Campanhas UME e Odres Cred: anunciar no máximo 10 parcelas a partir de 22/12/2026, no horário de Brasília.
- Iago: limitar imediatamente novas propostas e novas formalizações UME/Odres a 10 parcelas, conforme o pedido de que ele “agora” só tem essa permissão.
- Preservar acordos já formalizados, inclusive os que têm mais de 10 parcelas; emissão de suas cobranças não é uma nova negociação.

## O que foi confirmado
- A imagem anexada mostra opções de 11x, 14x e 18x.
- O gerador das mensagens da campanha diária usa teto de 18 parcelas e distribui as opções até esse máximo. As versões antiga e nova dos modelos usam esse gerador.
- O fechamento automático pelo Iago aceita até 18 parcelas. A tabela compartilhada de consulta também produz opções acima de 10, e a regra de recusa de condição máxima ainda reconhece 18x.

## Alterações
1. Aplicar um teto de 10 parcelas às ofertas das campanhas na data de vigência, tanto no texto completo como na variável com opções. Recalcular cada valor pela quantidade correta; não apenas trocar “18x” por “10x”. Manter à vista, parcela mínima, benefícios e condições financeiras existentes.
2. Antes da vigência, conferir campanhas UME/Odres já preparadas ou agendadas que ainda tenham itens não enviados. Corrigir somente ofertas pendentes com dados suficientes para recalcular com segurança. Quando não for possível confirmar os valores, impedir o envio da oferta incompatível e apresentar o motivo ao administrador. Preservar mensagens já enviadas e seu histórico.
3. No Iago, filtrar opções acima de 10 em consultas, propostas anteriores, respostas pelo botão e propostas recebidas do portal. Ao encontrar uma proposta antiga de 11x a 18x, explicar o novo limite e oferecer condições válidas que o cliente precisa aceitar novamente; nunca presumir aceite ou alterar silenciosamente a escolha.
4. Validar o limite novamente antes da formalização financeira. O Iago não pode criar um novo acordo acima de 10 mesmo que a conversa, uma escolha armazenada ou a resposta automática ainda contenha esse número.
5. Atualizar a orientação do Iago e o reconhecimento de recusa da condição máxima para 10x, mantendo a resposta natural e os encaminhamentos humanos existentes.
6. Testar e disponibilizar as rotinas alteradas, sem enviar campanhas, criar acordos ou emitir cobranças reais para teste.

## Preservações
- Horários 08h, 12h e 17h30, quantidades diárias, seleção de destinatários e limites de custo não mudam.
- Nenhum novo agendamento, consulta periódica ou aumento de volume.
- Não alterar permissões ou rotinas próprias dos parceiros incidentalmente.
- Não alterar a calculadora assistida neste pedido. O portal mantém sua política específica já definida, inclusive limites inferiores a 10 quando aplicáveis.
- Preservar janela Meta, não lidas, proteção após resposta humana, supressão, identidade, deduplicação e validações financeiras.

## Verificações
- Campanhas antes e depois de 22/12 BRT, incluindo a virada do dia em UTC.
- Ofertas UME e Odres de saldos pequenos e grandes: nenhum parcelamento superior a 10 após a vigência, mantendo parcela mínima e valores coerentes.
- Opções de 10x válidas; 11x e 18x recusadas pelo fechamento do Iago antes de qualquer chamada financeira.
- Proposta antiga acima do teto exige nova escolha e confirmação; acordo já existente de 18 parcelas continua preservado.
- Verificar os itens pendentes das campanhas afetadas e testar a revalidação antes de envio, sem disparos reais.
- Executar os testes relevantes, conferir tipagem/compilação e publicar as funções.

## Detalhes técnicos
- Alterar o gerador em `_shared/oferta-carteira.ts` e seus consumidores em `carteira-sftp-auto`, incluindo as variantes de modelo.
- Inspecionar a admissão e o envio em `envio-meta-massa-iniciar` / `envio-meta-massa-tick` para garantir a vigência sobre itens pendentes sem reescrever histórico.
- Aplicar limite específico do Iago nos consumidores das tabelas compartilhadas, evitando mudar a calculadora manual como efeito colateral.
- Atualizar `_shared/iago-acordo-auto.ts`, seleção de proposta em `_shared/iago-proposta-atendente.ts`, negociação em `iago-atendimento` e reconhecimento em `_shared/iago-recusa-desbloqueio.ts`.
- Centralizar o teto e a vigência em regra pura reutilizável pelos fluxos afetados; manter recálculo financeiro e autorização no servidor.
