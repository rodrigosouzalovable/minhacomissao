# Afternoon portfolio campaign
- The `tarde15` lot fills enrichment shortfalls from the portfolio RPC in a 40/60 split, deduplicating CPF and phone suffix, so a small enrichment remainder never discards the available portfolio capacity.
- `complemento15` subtracts all owner-scoped afternoon job totals, including errors, and refuses while a previous job is running; normal callbacks refuse existing lots to preserve the approved cap and schedule without retries to failed clients.- Dated UME settlement lots (QUITACAO_UME in economia.ts) swap only the UME candidates for a balance-capped RPC and raise the morning share within the same daily cap; an RPC failure keeps the normal selection so the Odres lot is never lost.

- Odres economy filtering runs inside the portfolio RPC before ranking and quota selection; keep the sender revalidation and 2,000/4,000/6,000 cumulative daily reservations, so exhausted contacts never consume the lot target and already-reserved contacts are not resent.
