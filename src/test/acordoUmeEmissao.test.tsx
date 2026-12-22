import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AcordoUmeApiDialog } from '@/components/inbox/meta/AcordoUmeApiDialog';

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), admin: false }));
const userId = '00000000-0000-4000-8000-000000000001';
const acordoId = '00000000-0000-4000-8000-000000000002';
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  functions: { invoke: mocks.invoke },
  auth: { getUser: async () => ({ data: { user: { id: userId } } }) },
  from: (table: string) => {
    const q: any = {
      select: () => q, eq: () => q,
      maybeSingle: async () => ({ data: { nome: 'Funcionário' }, error: null }),
      single: async () => ({ data: { id: acordoId, termo_formalizacao_status: 'pendente' }, error: null }),
      order: async () => ({ data: table === 'profiles' ? [] : [{ numero_parcela: 1 }], error: null }),
    };
    return q;
  },
} }));
vi.mock('@/hooks/useUserRole', () => ({ useUserRole: () => ({ isAdmin: mocks.admin }) }));
vi.mock('@/hooks/useTetoUmeEquipe', () => ({ useTetoUmeEquipe: () => ({ data: { max_parcelas: 18 } }) }));
vi.mock('@/hooks/useDiasAtrasoSftp', () => ({ useDiasAtrasoSftp: () => ({ data: 261, dataUpdatedAt: 1, isFetching: false }) }));
vi.mock('@/components/inbox/meta/UmeLoginBox', () => ({ UmeLoginBox: () => null }));
vi.mock('@/components/inbox/meta/LancarAcordoConversa', () => ({ formatarTelefoneBr: (s: string) => s, somarMeses: vi.fn() }));
vi.mock('@/components/acordos/FormalizarTermoDialog', () => ({ FormalizarTermoDialog: ({ open, onComplete }: any) => open ? <button onClick={onComplete}>Concluir termo de teste</button> : null }));

const resultado = { renegotiationId: '123456', payments: [
  { number: 1, paymentId: 'p1', value: 200, dueDate: '2026-12-21' },
  { number: 2, paymentId: 'p2', value: 200, dueDate: '2027-01-21' },
] };
const ok = (data: object) => ({ data: { success: true, ...data }, error: null });
function abrir() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><AcordoUmeApiDialog open onOpenChange={() => {}}
    proposta={{ cpf: '12345678900', credor: 'odres_cred', total: 400, parcelas: 2, primeiroVencimento: '2026-12-21' }}
    telefoneContato="62999999999" /></QueryClientProvider>);
}
async function efetivar() {
  abrir();
  await screen.findByDisplayValue('CLIENTE TESTE');
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Dias de atraso' })).toHaveValue('261'));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Confirmei que este telefone é do cliente' }));
  const simular = screen.getByRole('button', { name: 'Simular na UME' });
  await waitFor(() => expect(simular).toBeEnabled());
  fireEvent.click(simular);
  const confirmar = screen.getByRole('button', { name: 'Efetivar acordo' });
  await waitFor(() => expect(confirmar).toBeEnabled());
  fireEvent.click(confirmar);
}
beforeEach(() => {
  mocks.admin = false;
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  mocks.invoke.mockReset().mockImplementation(async (_name: string, { body }: any) => {
    if (body.acao === 'carregar') return ok({ cliente: { borrowerId: '42', nome: 'CLIENTE TESTE', carteira: '217490215' }, parcelas: [{ installment_id: 'i1', valor: 400 }], totalAberto: 400 });
    if (body.acao === 'simular' || body.acao === 'efetivar') return ok({ resultado });
    if (body.acao === 'registrar') return ok({ acordoId });
    return ok({ boleto: { valor: 200, vencimento: '2026-12-21', pixCode: 'PIX-TESTE', invoiceUrl: 'https://example.com/boleto' } });
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('emissão pela Calculadora UME', () => {
  it.each([false, true])('salva automaticamente e libera boleto sem exigir termo, administrador=%s', async (admin) => {
    mocks.admin = admin;
    await efetivar();
    await screen.findByText('Salvo em Meus Acordos');
    expect(screen.queryByRole('button', { name: 'Concluir termo de teste' })).not.toBeInTheDocument();
    expect(mocks.invoke).toHaveBeenCalledWith('ume-acordo-api', expect.objectContaining({ body: expect.objectContaining({ acao: 'registrar', renegotiationId: '123456', operadorId: userId, payments: resultado.payments }) }));
    const boleto = screen.getByRole('button', { name: 'Gerar boleto e PIX da primeira parcela' });
    expect(boleto).toBeEnabled();
    expect(mocks.invoke.mock.calls.filter(([name]) => name === 'ume-boleto')).toHaveLength(0);
    await waitFor(() => expect(boleto).toBeEnabled());
    fireEvent.click(boleto);
    await screen.findByText('PIX-TESTE');
    expect(mocks.invoke).toHaveBeenCalledWith('ume-boleto', expect.objectContaining({ body: expect.objectContaining({ renegotiationId: '123456', paymentId: 'p1' }) }));
  });
  it('preserva efetivação e permite tentar somente o salvamento novamente após falha', async () => {
    const normal = mocks.invoke.getMockImplementation()!;
    let registros = 0;
    mocks.invoke.mockImplementation(async (name, args) => {
      if (args.body.acao === 'registrar' && ++registros === 1) return { data: { success: false, message: 'Falha de teste ao salvar' }, error: null };
      return normal(name, args);
    });
    await efetivar();
    await screen.findByText(/O registro local não foi concluído/);
    expect(screen.getByRole('button', { name: 'Gerar boleto e PIX da primeira parcela' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar em Meus Acordos' }));
    await screen.findByText('Salvo em Meus Acordos');
    expect(mocks.invoke.mock.calls.filter(([, args]) => args.body.acao === 'efetivar')).toHaveLength(1);
    expect(registros).toBe(2);
  });
  it('copia a mensagem somente por ação do operador e oferece alternativa se falhar', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permissão de teste'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    await efetivar();
    await screen.findByText('Salvo em Meus Acordos');
    fireEvent.click(screen.getByRole('button', { name: 'Gerar boleto e PIX da primeira parcela' }));
    const copiar = await screen.findByRole('button', { name: 'Copiar mensagem com boleto e PIX' });
    expect(writeText).not.toHaveBeenCalled();
    fireEvent.click(copiar);
    const manual = await screen.findByRole('textbox', { name: 'Mensagem para copiar manualmente' });
    expect((manual as HTMLTextAreaElement).value).toContain('https://example.com/boleto');
    expect((manual as HTMLTextAreaElement).value).toContain('Você também pode acompanhar seu acordo pelo nosso portal de negociação: https://meusacordos.com.br/odrescred');
    expect((manual as HTMLTextAreaElement).value).toContain('📅 *2º vencimento:* 21/01/2027');
    expect((manual as HTMLTextAreaElement).value).not.toContain('App UME');
    expect(writeText).toHaveBeenCalledTimes(1);
  });
  it('não registra nem libera cobrança se a UME omitir identificadores oficiais', async () => {
    const normal = mocks.invoke.getMockImplementation()!;
    mocks.invoke.mockImplementation((name, args) => args.body.acao === 'efetivar' ? ok({ resultado: { renegotiationId: '123456', payments: [] } }) : normal(name, args));
    await efetivar();
    await screen.findByText(/não devolveu os identificadores de todas as parcelas/);
    expect(mocks.invoke.mock.calls.filter(([, args]) => args.body.acao === 'registrar')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Gerar boleto e PIX da primeira parcela' })).toBeDisabled();
  });
});