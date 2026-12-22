import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AcordoUmeApiDialog } from '@/components/inbox/meta/AcordoUmeApiDialog';
const mocks = vi.hoisted(() => ({ admin: true, loading: false, userId: 'ee649720-b8ce-47a2-859e-100a3a9ae6bb', invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  functions: { invoke: mocks.invoke }, auth: { getUser: async () => ({ data: { user: { id: mocks.userId } } }) },
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { nome: 'Operador' } }), order: async () => ({ data: [] }) }) }) }),
} }));
vi.mock('@/hooks/useUserRole', () => ({ useUserRole: () => ({ isAdmin: mocks.admin, loading: mocks.loading }) }));
vi.mock('@/hooks/useTetoUmeEquipe', () => ({ useTetoUmeEquipe: () => ({ data: { max_parcelas: 10 } }) }));
vi.mock('@/hooks/useDiasAtrasoSftp', () => ({ useDiasAtrasoSftp: () => ({ data: 189, isFetching: false }) }));
vi.mock('@/components/inbox/meta/UmeLoginBox', () => ({ UmeLoginBox: () => null }));
vi.mock('@/components/inbox/meta/LancarAcordoConversa', () => ({ formatarTelefoneBr: (s: string) => s, somarMeses: vi.fn() }));
function abrir() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}><AcordoUmeApiDialog open onOpenChange={() => {}} cpfInicial="10209136731" /></QueryClientProvider>); }
beforeEach(() => {
  mocks.admin = true; mocks.loading = false; mocks.userId = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
  mocks.invoke.mockReset().mockImplementation(async (_name, { body }) => ({ data: body.acao === 'consultar_ultimo' ? { success: true, acordo: null }
    : { success: true, cliente: { borrowerId: '9', nome: 'CLIENTE', carteira: '217490215' }, parcelas: [], totalAberto: 1000 }, error: null }));
});
afterEach(cleanup);
it('usa a carteira do CPF mesmo após marcar outro credor e atualizar', async () => {
  abrir(); await screen.findByRole('region', { name: 'Último acordo na UME' });
  fireEvent.click(screen.getByRole('button', { name: 'UME' }));
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
  await waitFor(() => expect(mocks.invoke.mock.calls.filter(([, { body }]) => body.acao === 'consultar_ultimo')).toHaveLength(2));
  expect(mocks.invoke.mock.calls.filter(([, { body }]) => body.acao === 'consultar_ultimo').every(([, { body }]) => body.empresa === 'odres_cred')).toBe(true);
  expect(screen.getByRole('button', { name: 'Odres Cred' })).toHaveClass('bg-primary');
});
it('troca de Odres para UME ao pesquisar outro CPF sem consultar com o credor anterior', async () => {
  abrir(); await screen.findByRole('region', { name: 'Último acordo na UME' });
  let concluir: (r: unknown) => void;
  mocks.invoke.mockImplementation(async (_name, { body }) => body.acao === 'carregar'
    ? await new Promise((resolve) => { concluir = resolve; })
    : { data: { success: true, acordo: null }, error: null });
  fireEvent.change(screen.getByPlaceholderText('000.000.000-00'), { target: { value: '16027807733' } });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar parcelas' }));
  expect(screen.queryByRole('region', { name: 'Último acordo na UME' })).not.toBeInTheDocument();
  expect(mocks.invoke.mock.calls.filter(([, { body }]) => body.acao === 'consultar_ultimo')).toHaveLength(1);
  concluir!({ data: { success: true, cliente: { borrowerId: '8', nome: 'OUTRO CLIENTE', carteira: '201845262' }, parcelas: [], totalAberto: 500 }, error: null });
  await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith('ume-api-action', { body: { cpf: '16027807733', empresa: 'mundo_da_moda', acao: 'consultar_ultimo' } }));
  expect(mocks.invoke.mock.calls.some(([, { body }]) => body.acao === 'consultar_ultimo' && body.cpf === '16027807733' && body.empresa === 'odres_cred')).toBe(false);
});
it('não consulta o último acordo com credor presumido se a carteira é desconhecida', async () => {
  mocks.invoke.mockResolvedValue({ data: { success: true, cliente: { borrowerId: '9', nome: 'CLIENTE', carteira: 'desconhecida' }, parcelas: [], totalAberto: 1000 }, error: null });
  abrir(); await screen.findByRole('textbox', { name: 'Nome do cliente' });
  fireEvent.click(screen.getByRole('button', { name: 'UME' }));
  expect(screen.queryByRole('region', { name: 'Último acordo na UME' })).not.toBeInTheDocument();
  expect(mocks.invoke.mock.calls.some(([, { body }]) => body.acao === 'consultar_ultimo')).toBe(false);
});
it('proprietário admin vê consulta do último acordo junto ao lançamento', async () => {
  abrir(); await screen.findByRole('region', { name: 'Último acordo na UME' });
  await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith('ume-api-action', { body: { cpf: '10209136731', empresa: 'odres_cred', acao: 'consultar_ultimo' } }));
});
it.each(['funcionario', 'outro-admin', 'carregando'])('não mostra nem consulta para %s', async (tipo) => {
  if (tipo === 'funcionario') mocks.admin = false;
  if (tipo === 'outro-admin') mocks.userId = 'outro-admin';
  if (tipo === 'carregando') mocks.loading = true;
  abrir(); await screen.findByRole('textbox', { name: 'Nome do cliente' });
  expect(screen.queryByRole('region', { name: 'Último acordo na UME' })).not.toBeInTheDocument();
  expect(mocks.invoke.mock.calls.filter(([name]) => name === 'ume-api-action')).toHaveLength(0);
});