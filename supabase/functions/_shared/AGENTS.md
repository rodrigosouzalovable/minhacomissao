# Shared function rules
- UME account selection stays in ume-conta.ts: Souza e Ribeiro uses external-integrations with UME_EXT_* company credentials, never attendant tokens; Amaral stays isolated on its legacy account until its own new credentials arrive.
- Persist UME renegotiationId/paymentId for exact invoices; missing legacy IDs require backoffice, and timeout/5xx never auto-retries financial POSTs.
