import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AbrirAcordoCliente } from '@/components/inbox/meta/AbrirAcordoCliente';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), user: { id: 'operador' } as { id: string } | null }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mocks.user }) }));
const acordo = { id: 'acordo-1', empresa: 'odres_cred', status: 'ativo', criado_em: '2026-12-28T12:00:00Z', valor_total: 500 };
function abrir(cpf = '381.438.873-91') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter><AbrirAcordoCliente open cpf={cpf} /></MemoryRouter></QueryClientProvider>);
}
beforeEach(() => { mocks.user = { id: 'operador' }; mocks.rpc.mockReset().mockResolvedValue({ data: { itens: [acordo], mais: false }, error: null }); });
afterEach(cleanup);

describe('atalho ao acordo da Consulta UME', () => {
  it('um único acordo abre diretamente em nova aba com CPF normalizado', async () => {
    abrir();
    const link = await screen.findByRole('link', { name: 'Abrir acordo em nova aba' });
    expect(link).toHaveAttribute('href', '/acordos/acordo-1');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(mocks.rpc).toHaveBeenCalledWith('consulta_ume_acordos', { p_cpf: '38143887391', p_offset: 0 });
    expect(screen.queryByRole('button', { name: 'Selecionar acordo' })).not.toBeInTheDocument();
  });
  it('vários acordos oferecem lista, incluindo não ativos, cada um em nova aba', async () => {
    mocks.rpc.mockResolvedValue({ data: { itens: [acordo, { ...acordo, id: 'acordo-2', empresa: 'mundo_da_moda', status: 'quebrado' }], mais: false }, error: null });
    abrir();
    fireEvent.pointerDown(await screen.findByRole('button', { name: 'Selecionar acordo' }), { button: 0, ctrlKey: false, pointerType: 'mouse' });
    const item = await screen.findByRole('menuitem', { name: /UME · Quebrado/ });
    expect(item).toHaveAttribute('href', '/acordos/acordo-2');
    expect(item).toHaveAttribute('target', '_blank');
  });
  it('sem acordo não cria link para uma ficha inexistente', async () => {
    mocks.rpc.mockResolvedValue({ data: { itens: [], mais: false }, error: null });
    abrir();
    await screen.findByText('Nenhum acordo acessível para este CPF.');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
  it('falha de consulta oferece retomada e não afirma que não há acordo', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: null, error: new Error('indisponível') });
    abrir();
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar buscar acordo novamente' }));
    await screen.findByRole('link', { name: 'Abrir acordo em nova aba' });
  });
  it('CPF incompleto ou sem sessão não consulta', async () => {
    abrir('381');
    expect(mocks.rpc).not.toHaveBeenCalled();
    cleanup(); mocks.user = null;
    abrir();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('permite carregar os demais acordos sem perder os anteriores', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: { itens: [acordo, { ...acordo, id: 'acordo-2' }], mais: true }, error: null })
      .mockResolvedValueOnce({ data: { itens: [{ ...acordo, id: 'acordo-3', status: 'concluido' }], mais: false }, error: null });
    abrir();
    fireEvent.pointerDown(await screen.findByRole('button', { name: 'Selecionar acordo' }), { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Carregar mais acordos' }));
    await screen.findByRole('menuitem', { name: /Concluído/ });
    await waitFor(() => expect(mocks.rpc).toHaveBeenLastCalledWith('consulta_ume_acordos', { p_cpf: '38143887391', p_offset: 2 }));
    expect(screen.getAllByRole('menuitem')).toHaveLength(3);
  });
});