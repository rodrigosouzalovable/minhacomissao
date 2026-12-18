# Page rules
- Inbox Meta list, count and server search keep `.eq('arquivado', false)` even though Arquivados no longer exists, because the table's paging indexes start with that column; without it the list hits statement timeouts.
- Inbox folder refresh reloads the currently selected folder without resetting the manual selection, because switching to Padrão loses custom-box context.

- SFTP payment extraction uses a dedicated browser worker with bounded file blocks and workbook batches, validates every wallet header and preserves actual payment dates; Amaral users are restricted by `equipe_ume='amaral'` to the extractor route and wallets 209701249/201887125, never administrator settlement RPCs or owner wallets, avoiding extra Cloud routines and cross-wallet writes.
