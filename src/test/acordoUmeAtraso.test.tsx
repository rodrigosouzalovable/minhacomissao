import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AcordoUmeApiDialog } from '@/components/inbox/meta/AcordoUmeApiDialog';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), invoke: vi.fn(), admin: true }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  rpc: mocks.rpc, functions: { invoke: mocks.invoke },
  auth: { getUser: async () => ({ data: { user: null } }) },
  from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ data: [] }) }) }) }),
} }));
vi.mock('@/hooks/useUserRole', () => ({ useUserRole: () => ({ isAdmin: mocks.admin }) }));
vi.mock('@/hooks/useTetoUmeEquipe', () => ({ useTetoUmeEquipe: () => ({ data: { max_parcelas: 18 } }) }));
vi.mock('@/components/inbox/meta/UmeLoginBox', () => ({ UmeLoginBox: () => null }));
vi.mock('@/components/acordos/FormalizarTermoDialog', () => ({ FormalizarTermoDialog: () => null }));
vi.mock('@/components/inbox/meta/LancarAcordoConversa', () => ({ formatarTelefoneBr: (s: string) => s, somarMeses: vi.fn() }));

const resposta = { data: { success: true, cliente: { borrowerId: '15673025', nome: 'LUCAS GOMES PASCOAL', carteira: '217490215' }, parcelas: [], totalAberto: 658.95 }, error: null };
function abrir() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(<QueryClientProvider client={client}><AcordoUmeApiDialog open onOpenChange={() => {}} cpfInicial="08042134614" /></QueryClientProvider>);
}
async function campo() {
  return screen.findByRole('textbox', { name: 'Dias de atraso' });
}
beforeEach(() => {
  mocks.admin = true;
  mocks.rpc.mockReset().mockResolvedValue({ data: { encontrado: true, dias_atraso: 304 }, error: null });
  mocks.invoke.mockReset().mockResolvedValue(resposta);
});
afterEach(cleanup);

describe('atraso no lançamento UME/Odres', () => {
  it('preenche quando a consulta de atraso termina antes das parcelas e não limpa ao buscar novamente', async () => {
    let concluir!: (r: typeof resposta) => void;
    mocks.invoke.mockImplementationOnce(() => new Promise((resolve) => { concluir = resolve; }));
    abrir();
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalled());
    await act(async () => { concluir(resposta); });
    const input = await campo();
    await waitFor(() => expect(input).toHaveValue('304'));
    fireEvent.click(screen.getByRole('button', { name: 'Buscar parcelas' }));
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(input).toHaveValue('304'));
  });
  it('atualiza pelo botão e substitui uma correção manual sem alterar os termos', async () => {
    abrir();
    const input = await campo();
    await waitFor(() => expect(input).toHaveValue('304'));
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Total do acordo' }), { target: { value: '1200,00' } });
    mocks.rpc.mockResolvedValueOnce({ data: { encontrado: true, dias_atraso: 305 }, error: null });
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar dias de atraso' }));
    await waitFor(() => expect(input).toHaveValue('305'));
    expect(screen.getByRole('textbox', { name: 'Total do acordo' })).toHaveValue('1200,00');
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
  });
  it('permite atualizar para funcionário sem liberar edição manual', async () => {
    mocks.admin = false;
    mocks.rpc.mockResolvedValueOnce({ data: { encontrado: true, dias_atraso: null }, error: null });
    abrir();
    const input = await campo();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Atualizar dias de atraso' })).toBeEnabled());
    expect(input).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar dias de atraso' }));
    await waitFor(() => expect(input).toHaveValue('304'));
    expect(input).toBeDisabled();
  });
  it('não apaga valor confirmado se a nova consulta falhar', async () => {
    abrir();
    const input = await campo();
    await waitFor(() => expect(input).toHaveValue('304'));
    mocks.rpc.mockResolvedValueOnce({ data: null, error: new Error('indisponível') });
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar dias de atraso' }));
    await screen.findByText('Não foi possível consultar os dias de atraso. Tente atualizar novamente.');
    expect(input).toHaveValue('304');
  });
  it('não inventa atraso zero nem conclui quitação quando falta vencimento', async () => {
    mocks.rpc.mockResolvedValue({ data: { encontrado: true, dias_atraso: null }, error: null });
    abrir();
    const input = await campo();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Atualizar dias de atraso' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar dias de atraso' }));
    await screen.findByText('Não há vencimento em atraso identificado no SFTP. Isso não confirma quitação; consulte a situação na UME.');
    expect(input).toHaveValue('');
  });
  it('não aplica a resposta atrasada de outro CPF', async () => {
    abrir();
    const input = await campo();
    await waitFor(() => expect(input).toHaveValue('304'));
    let concluir!: (r: unknown) => void;
    mocks.rpc.mockImplementationOnce(() => new Promise((resolve) => { concluir = resolve; }))
      .mockResolvedValue({ data: { encontrado: true, dias_atraso: 77 }, error: null });
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar dias de atraso' }));
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledTimes(2));
    fireEvent.change(screen.getByPlaceholderText('000.000.000-00'), { target: { value: '12345678900' } });
    await waitFor(() => expect(input).toHaveValue('77'));
    await act(async () => { concluir({ data: { encontrado: true, dias_atraso: 999 }, error: null }); });
    expect(input).toHaveValue('77');
  });
});