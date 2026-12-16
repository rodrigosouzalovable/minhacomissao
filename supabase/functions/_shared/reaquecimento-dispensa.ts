const ORIGENS = new Set(['recuperacao_novo_mundo', 'recuperacao_cadastral', 'lead_google_maps', 'meta_teste']);
export const dispensarRespostaReaquecimento = (origem: unknown, entrada: boolean) => entrada && ORIGENS.has(String(origem || ''));
