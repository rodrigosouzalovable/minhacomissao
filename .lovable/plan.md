# Proposta de Cobrança – Residencial Bueno América 228

Página pública e bonita com a proposta, para enviar o link ao síndico, e um PDF idêntico para anexar.

## Destinatário e proponente
- Cliente: Residencial Bueno América 228 – CNPJ 28.417.706/0001-72 (aos cuidados do síndico).
- Proponente: Souza e Ribeiro Sociedade de Advogados – CNPJ 05.950.717/0001-18.
- Advogado responsável: Luiz Carlos de Souza – (62) 99679-9697 – luizcarlos_adv@terra.com.br.

## Conteúdo da página (seções)
1. Capa: título "Proposta de Serviços Jurídicos e de Cobrança", nome do condomínio, data.
2. Quem somos: apresentação curta do escritório e da estrutura de cobrança (equipe, WhatsApp oficial, portal de negociação, acompanhamento de acordos).
3. Serviços e honorários (3 cartões):
   - Assessoria jurídica: 2 salários mínimos por mês.
   - Cobrança extrajudicial: 20% de honorários sobre o débito em aberto da unidade.
   - Cobrança judicial: ajuizamento das ações, com 20% de honorários cobrados do devedor.
4. Como funciona: etapas (envio da lista de inadimplentes → notificação e negociação → acordo e acompanhamento → ação judicial quando necessário) e relatórios ao síndico.
5. Diferenciais: atendimento digital, transparência, repasse e prestação de contas.
6. Próximos passos e contato, com botão de WhatsApp e e-mail, e botão "Baixar PDF".

## Visual
Azul-marinho e dourado discreto, tipografia elegante (serifada nos títulos), muito espaço em branco, ícones finos; ótimo no celular.

## Detalhes técnicos
- Nova rota pública `/proposta/residencial-bueno-america` em `src/pages/PropostaBuenoAmerica.tsx`, fora das rotas protegidas; sem banco de dados.
- PDF gerado com reportlab (fonte com acentos) em `/mnt/documents/Proposta-Residencial-Bueno-America-228.pdf` e copiado para `public/` para o botão de download; revisão visual página a página.
- Link final: https://meusacordos.com.br/proposta/residencial-bueno-america (após publicar).

## A confirmar no texto
- Não citarei valor em reais do salário mínimo, apenas "2 salários mínimos vigentes", salvo pedido.
