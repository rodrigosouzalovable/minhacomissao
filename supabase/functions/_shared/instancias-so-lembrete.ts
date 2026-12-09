// Números reservados para lembretes de pagamento e confirmação de acordos.
// Nunca entram nas campanhas criadas automaticamente (carteira SFTP, lotes extras, B2B, USA).
export const INSTANCIAS_SO_LEMBRETE = new Set<string>([
  'b103ac3e-5781-47c4-8e11-24a323f5f0ee', // Novo Mundo 3144
  '8b708203-4d4e-48d1-84fd-62d07946571f', // Principal provisório 62 8269-0775
]);
export const semInstanciasSoLembrete = (ids: string[]) => ids.filter((id) => !INSTANCIAS_SO_LEMBRETE.has(id));
