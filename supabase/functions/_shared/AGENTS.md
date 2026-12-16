# Shared function rules
- UME account selection stays in ume-conta.ts: Souza e Ribeiro uses external-integrations with UME_EXT_* company credentials, never attendant tokens; Amaral stays isolated on its legacy account until its own new credentials arrive.
- Persist UME renegotiationId/paymentId for exact invoices; missing legacy IDs require backoffice, and timeout/5xx never auto-retries financial POSTs.
- The exact Falar com atendente button uses iago-proposta-atendente.ts to send the existing authorized offer in the Inbox calculator format without AI; typed human requests still transfer, and identity/human-ownership safeguards remain mandatory.
