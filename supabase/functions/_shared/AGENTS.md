# Shared function rules
- UME account selection stays in ume-conta.ts: Souza e Ribeiro uses external-integrations with UME_EXT_* company credentials, never attendant tokens; Amaral stays isolated on its legacy account until its own new credentials arrive.
- Persist UME renegotiationId/paymentId for exact invoices; missing legacy IDs require backoffice, and timeout/5xx never auto-retries financial POSTs.
- The exact Falar com atendente button or a short explicit renegotiation intent uses iago-proposta-atendente.ts to send the existing authorized offer without AI; typed human requests still transfer, and identity/human-ownership safeguards remain mandatory.
- Human-message detection checks origem_envio before user_id because internal IAGO sends are stored under the admin user; an IAGO greeting must never silence the next client reply.
- BM selection may reuse a short service/owner-scoped cache, but owner sends reserve an exact rolling quota atomically immediately before Graph; uncertain acceptance stays reserved and partners keep their legacy path.

- IAGO safety decisions live in iago-protecao.ts and run before PIX questions and follow-ups; confirmed wrong contacts are silently suppressed with checked writes, while payment allegations cancel collection without changing accounting records.
- New IAGO agreements use negociacao-data.ts for customer-only date selection and explicit confirmation within D+10; revalidate the latest incoming message before the financial POST so consecutive replies cannot authorize stale terms.
- UME/Odres debt sends and financial actions require an exact CPF+phone match from current SFTP, an active agreement or recorded official/manual confirmation (identidade-ume.ts); enrichment-only, conflicting or inconclusive identities fail closed before Meta, debt disclosure, PIX or agreement creation, and partners stay outside the owner-only campaign guard.

- IAGO doubts persist a silent human-review state before tag rotation, re-read claimed state before work, and block takeover/sweeps until human release; payment links are certified only from exact production invoice provenance in the current thread.

- Assistant sends never repeat a text in a conversation: enviarTexto reads the thread's own sends (24h; payment codes 10 min) via iago-anti-repeticao.ts, a fully blocked PADRÃO reply hands off silently, and WhatsApp system notices are never treated as customer speech. In UME/Odres negotiation the fixed date/confirmation wording runs only when the turn is about date, acceptance or refusal; other turns keep the conversational reply and the pending terms, and a model-inferred choice needs the customer's own words.
