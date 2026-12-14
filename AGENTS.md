# Decisões técnicas
- Lottery simulations persist immutable pre-draw picks, compare three strategies against a random baseline, and use bounded daily synchronization with explicit source provenance; special ticket/fixture games remain simulation-disabled until their inputs are validated.
- Team agreement cards render bounded pages while totals/export retain the complete authorized dataset; limit summary concurrency and let cards load before payments to avoid browser stalls.
- Inbox initial batches stay small and message subscriptions depend on thread identity, not mutable unread state; stale thread reads must never overwrite another open conversation.
- Odres automatic campaign template changes use a tested BRT activation date and approved Utility copies, preserving fallback and already-created campaigns to prevent premature or unapproved sends.
- Meta recipient imports use quoted record serialization and explicit column roles; multiline variables never define recipient boundaries or standard fields.

<!-- LOVABLE:BEGIN -->
- Imported agreement documents preserve validated installments and manual review; never invent missing rows.
- Campaign media uses persisted recipient overrides and isolated send snapshots to preserve history.
- Campaign sharing is scoped read-only; no extra realtime channels.
- Recovery timings separate quality/delivery evidence using loaded cycles.
- Meta violation pauses require matching-entity confirmation; inconclusive reads never imply bans.
- Recovery volume changes use authenticated idempotent consent and shared atomic budgets.
- Template paths share atomic number/WABA cooldowns and a BM lease; selected-model deferrals reuse the worker without broad copying.
<!-- LOVABLE:END -->

- Resolve Meta redirects before rendering; save owner-scoped URLs atomically, override stale templates, preserve sent previews.

- Agreements need audited phone confirmation and sent/downloaded terms before completion.
- Inbox dialogs share parsing/state; require body/header values and validated button links, never guesses.
- Meta composer keeps editing during sends; guard submission and focus on activation only to preserve drafts and dialog focus.

- Meta webhook alerts need failed recovery and confirmed subscription errors, not timeouts.
- Installment values/payment dates use atomic recalculation RPCs; due dates and payments use dedicated authenticated RPCs.

- Inbox assignments/sends are atomic and authorized; IAGO rotates in PADRÃO and in custom boxes where it is a member, handing off only to that box's humans. Unread filtering precedes pagination; opening does not clear unread.
- Unknown Meta messages keep restricted diagnostics and show a clear content-unavailable notice.
- Inbox pool returns reuse authorized RPCs after individual Meta health confirmation; never bypass real blocks.
- Inbox media uses conversation-level authorization, never broad folder access, and the UI re-issues short links per viewer instead of trusting stored links.
- Meta→UAZAPI migration reuses the instance, verifies phone/inbox before disabling Meta, and preserves history.
- Certificate reservations belong to one instance; Meta refusal fails only that contact, preserving other sends and quotas.
- De 28/09 a 02/10/2026, o Certificado busca a data exata de um ano antes; não retoma D+5 a D+30 após o teste.
- Cobmais diário envia o XLSX a armazenamento privado e processa no servidor; staging/publicação são atômicos, chave = CPF+credor+contrato+parcela e vencimento é substituível.
- Meta stays owner-scoped; catalogs retain own Utility master links after copy reclassification so distribution continues; messaging still needs approved Utility copies.
- Template completion shares owner-scoped approved sources, pagination and atomic tier reservations.
- Clara logs automatic replies without closing; consecutive messages resolve offer, validity, scheduling and documents before AI.
- Campaign results use indexed suffix/CPF and time windows, without polling.
- “Não é o cliente” preserves suppression; the owner-admin hygiene register captures manual marks and conservatively classified incoming replies through triggers with indexed instance/suffix and CPF lookups, excludes partners, preserves manual evidence and confirmations, and never blocks message ingestion or sends messages.
- Navigation uses explicitly granted tabs; `parceiro_meta` scopes instances, never grants extra screens.
- Route role checks wait for the current session's user to be resolved before redirecting; stale roles never authorize another user.
- National leads have separate locks/scheduling and daily/monthly Google-account limits; no message sends or dollar caps.
- Destinatários confirmados sem WhatsApp usam categoria própria de supressão obrigatória por sufixo; falhas inconclusivas nunca são persistidas.
- Bell/Retornos share pending payments of active agreements; scheduled-return alerts avoid overdue queries, preventing popups and redundant fetching.
- Employee commission uses payment dates and independent tiers; office fees stay separate.
- Receipt views share a versioned ranking RPC and success cache invalidation for consistent totals without polling.
- UME loads client/totals first and alternatives on demand; bound waits, cache 12h without polling.
- Creditor negotiation templates keep independent editable text despite shared extraction/calculation.
- O IAGO participa do rodízio somente na PADRÃO, mas responde toda entrada UAZAPI da AQUECIMENTO com uma resposta curta, sem transferência e sem follow-up.
- A recuperação automática de números próprios RED/YELLOW opera diariamente das 08h às 19h BRT, exceto domingos, e desativa imediatamente remetentes com bloqueio real confirmado pela Meta.
- Maps blacklist matches suffixes, removes source contacts and prevents recreation.

- Meta payment errors share commercial classification and cached revalidation before alerts; inconclusive checks never claim unpaid billing or release protected senders.


- Maps warming/recovery share permanent suffix claims, consent/opt-out checks and one-time replies; uncertainty never releases claims.

- Manual Meta checks batch all owner-connected instances; automatic checks remain due-only to limit cost and timeouts.
- Overdue audits owner-admin cost consent; isolated scheduler credentials start bounded cycles and stop after drain.
- Inbox phone search uses indexed reverse ranges and bounded invoker RPC; RLS precedes pagination; opening selects the actual box.

- UME API calls use _shared/ume-api.ts (cached token, 30 req/min); production needs UME_PRD_LIBERADO=true. Boletos are generated by the ume-boleto function or iago-atendimento (explicit boleto/PIX requests), logged to ume_boleto_log; installment IDs are always sent as text. IDs come first from SFTP snapshots (01/06), then online lookup.
- Partner-owned Meta conversations never stay boxless: a DB trigger moves them to the partner's configured default box, keeping the admin PADRÃO box limited to the admin's numbers.
- SFTP UME/Odres payments for CPFs with an active agreement that did not match exactly settle the nearest open installment (±35 days) or append a new paid one, deduplicated across daily snapshots, so recurring files never double-count.
- Shared read-only lookups (sending instances, BM quotas, unread counts) use short in-memory caches/RPCs; sends still revalidate server-side, so caches never bypass limits.
- Inbox send errors share response-body extraction so text, attachments and audio preserve server refusals without automatic retries or reactivation.
- Campaign picks cap each sender at a fixed daily protection limit and the mass tick enforces a 5–10s minimum interval, spreading volume to protect Meta quality.
- Template onboarding queues the owner's main campaign templates (Odres portal, UME portal, Novo Mundo debt) with top priority so new numbers get them approved first.
- UME proposal text uses a per-user saved template filled locally; AI only suggests fields on explicit click.
- Public sign-up stays disabled; accounts are created by admins and team-wide reads require an app role (`is_staff_member`).
- UME calculator sends/agreements use the attendant's own UME login (server-only tokens; realm consultancy first, then analysts, since UME blocked analysts password grants on 2026-12-09), falling back to the company account only while admin switch ume_config_global.login_individual_obrigatorio is off; portal, cron and IAGO use the company account.
- Video factory (/admin/fabrica-videos) is admin-only via RLS and stores scripts, affiliate products, a posting queue and social account status (video_contas_sociais: profile/status only, never passwords or tokens); social logins go through official OAuth connectors checked on demand by video-social-status, which flags a wrong connected account, and nothing posts or spends money automatically until publishing permission exists.
- USA B2B trial clients (cliente_usa_config) get only /cliente-usa, /inbox and /conta via admin_definir_cliente_usa; they connect their own UAZAPI number through whatsapp-qr and whatsapp-chatbot answers with their own prompt under a per-trial reply cap, so they never see company data and AI cost stays bounded.
- iCred FGTS/consignado opportunities live in icred_oportunidades (admin-only RLS, unique CPF+product) and the iCred credential stays server-side as ICRED_CLIENT_ID, because the API documentation is still password-protected and calls must never expose the key.
- iCred Inbox uses a pure shared identity/preparation gate and a separate credit script; the IAGO entrypoint exits before debt lookups or replies while inactive, preventing unapproved spending and cross-domain debt disclosure.
- USA language repair uses a pure incoming-message resolver and local translated offer, bypassing only the recent-response interval; opt-outs, deduplication and response caps stay intact to avoid extra AI calls or unsolicited retries.
- Standalone UME calculator (/calculadora-ume) is visible to every staff user (not tab-gated, hidden from USA trial clients) and reuses ConsultaUmeDialog without onEnviar, using the PADRÃO box ceiling, so behaviour matches the Inbox calculator.
- Alerta de Promo (/admin/alerta-promo, admin-only) stores offers in alerta_promo_produtos and posts via the alerta-promo function to one configured UAZAPI group; Mercado Livre tokens live only in the service-only alerta_promo_ml_token table, and no cron runs until the owner approves its cost.
- Mercado Livre app keys are saved via alerta-promo (admin-only) into the service-only alerta_promo_ml_token table, falling back to ML_* secrets, so admins can link the API from the UI without exposing the secret.
- Agreement operator changes from team cards go through admin-only alterar_operador_acordo RPC with audit, so ownership changes are server-validated and traceable.
- Agreement recovery and first-installment repescagem derive eligible companies and creditor labels from the shared creditor map, so UME and Novo Mundo cannot be omitted or interchanged.
- COBMAIS (/cobmais) reads SFTP Odres/UME data only through SECURITY DEFINER RPCs cobmais_pesquisar/cobmais_ficha gated by admin or the '/cobmais' granted tab, because the carteira tables stay admin-only under RLS.
- Admin notices send only via admin_notificacoes_config.instancia_fixa_id, then instancia_reserva_id; no rotation, and parceiro_meta-owned instances are always excluded, so partner numbers never send the owner's notices.
- UME calculator installment ceiling is one global row (ume_teto_parcelas_caixa caixa='global') editable by system admins and Inbox box owners, so a change applies to every box.
- Lottery picks are kept forever; each sync checks every earlier pick of the modality against the newest draw for a full-combination match (loterias_repeticoes, unique pick+contest) so repeat alerts stay idempotent.
- Investment education uses shared pure calculation helpers, server-resolved admin role plus owner identity for navigation/access, and memory-only exercise state; no market feeds, persistence or real orders, to keep the learning area isolated and cost-free of new Cloud routines.
- In PADRÃO, iago-atendimento answers every client message regardless of attendant tags, active agreements or aguardando_humano, unless a human sent a manual message in the last 10 min, so no conversation is left unanswered; Novo Mundo boleto requests notify the admin (novo_mundo_boleto, 1x/day per contact) because the UME API cannot issue them.
- IAGO outgoing messages (origem_envio='iago') never clear Meta unread: the trigger, follow-up tick and Inbox live update skip them, so only human replies or manual dismissal end unread.
- The main public portal is /ume (root and legacy /novomundo redirect there) and the CPF lookup excludes Novo Mundo, whose collection ended 14/12/2026.
- The main contact number is the single constant in _shared/novo-mundo-3144.ts (temporarily 62 8269-0775 while 3144 is banned), mirrored in portal contact configs and the reminder-only set, so swapping it back is one coordinated edit.
- /benchmark/:token reads only aggregates via token-checked benchmark_publico; reply counts use a snapshot table (live count too slow).
