# Maintenance SQL
- Inbox retention SQL is the exact migration source and local database-test input; bounded owner-only batches preserve any client response and financial/evidence dependencies, because conversation deletion must not cascade accounting history.
- Install message-protection triggers separately from multi-table indexes to avoid deadlocks with live ingestion; use a chronological partial index and persisted cursor to avoid scanning the full backlog per small batch.
- One-time seven-day cleanup uses its own fixed-cutoff cursor and starts in dry-run mode until backup confirmation; daily thirty-day retention remains unchanged.
- Owner BM quotas use lazy per-instance hourly summaries plus an exact boundary-log count and atomic reservations; event-driven writes preserve rolling limits without new polling.
