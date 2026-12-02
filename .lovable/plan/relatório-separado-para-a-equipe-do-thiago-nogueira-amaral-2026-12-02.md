# Relatório separado para a equipe do Thiago Nogueira (Amaral)

O número **AMARAL 62 8246-4937** já está conectado e pertence ao Thiago. Ele vai enviar o relatório da equipe dele nos mesmos horários do seu.

## O que muda

**Relatório do Thiago (novo)**
- Mesmo formato e mesmos horários (parciais e consolidado do fim do dia).
- Título: "PARCIAL dd/mm — hh • EQUIPE AMARAL".
- Conta só as instâncias Meta do Thiago (as 32 dele) e as conversas desses números.
- Qualificações: só as que foram lançadas nas conversas dessas instâncias.
- Sem as linhas "Acordos lançados", "Valor em acordos" e "Acumulado do mês". O CPC-A e as ligações também saem, porque dependem dos acordos e do discador.
- Sai **apenas** pelo número AMARAL 62 8246-4937, para 62 8164-5150, 61 9942-5512 e 62 8291-4041.
- Se esse número cair, o relatório não sai por nenhum número seu. Você recebe um aviso de falha.

**Seu relatório (ajuste)**
- Passa a excluir as mensagens e qualificações das instâncias do Thiago, para que os números de vocês não se misturem.
- Os destinos e o formato continuam iguais.

## Detalhes técnicos

- `relatorio-acionamentos-sync`: calcular os conjuntos de instâncias (as do admin e as do Thiago, via `meta_whatsapp_instances.user_id` e `meta_instance_parceiros`). Filtrar `meta_whatsapp_mensagens` com `instancia_id` (`not in` para o admin, `in` para o Thiago). Qualificações filtradas pelo `instancia_id` do contato.
- A tabela `relatorio_acionamentos` continua guardando só os seus dados. O relatório do Thiago é calculado na hora e não é gravado.
- Envio do Thiago pelo UAZAPI usando a instância fixa `1a4f42c9-…` (user_whatsapp_instances), sem rodízio e sem passar pelos números do admin. Chave de idempotência própria (`relat-amaral-…`).
- Não cria nenhuma rotina agendada nova: o relatório do Thiago roda dentro do agendamento atual, com uma leitura a mais por execução (custo desprezível).
- Regra no AGENTS.md: os relatórios de parceiro são separados por instância e enviados só pela instância do parceiro.
