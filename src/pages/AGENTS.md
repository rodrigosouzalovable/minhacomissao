# Page rules
- Inbox Meta list, count and server search keep `.eq('arquivado', false)` even though Arquivados no longer exists, because the table's paging indexes start with that column; without it the list hits statement timeouts.
- Inbox folder refresh reloads the currently selected folder without resetting the manual selection, because switching to Padrão loses custom-box context.
