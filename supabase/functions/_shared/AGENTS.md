# Shared function rules
- UME account selection stays in ume-conta.ts: Souza e Ribeiro uses external-integrations with UME_EXT_* company credentials, never attendant tokens; Amaral stays isolated on its legacy account until its own new credentials arrive.
- Persist UME renegotiationId/paymentId for exact invoices; missing legacy IDs require backoffice, and timeout/5xx never auto-retries financial POSTs.
- The exact Falar com atendente button or a short explicit renegotiation intent uses iago-proposta-atendente.ts to send the existing authorized offer without AI; typed human requests still transfer, and identity/human-ownership safeguards remain mandatory.
- Human-message detection checks origem_envio before user_id because internal IAGO sends are stored under the admin user; an IAGO greeting must never silence the next client reply.
