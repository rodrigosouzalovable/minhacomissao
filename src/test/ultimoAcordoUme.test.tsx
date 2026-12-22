import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { UltimoAcordoUme } from '@/components/inbox/meta/UltimoAcordoUme';
const mocks = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: mocks.invoke } } }));
const acordo = { renegotiationId: '123', status: 'DUE', totalAmount: 250, createdAt: '2026-12-20T12:00:00Z', payments: [{ number: 1, amount: 125, dueDate: '2026-12-23', status: 'PAID' }, { number: 2, amount: 125, dueDate: '2027-01-23', status: 'DUE' }] };
const onQuebrado = vi.fn(), busy = vi.fn();
function abrir() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
    <UltimoAcordoUme cpf="10209136731" empresa="odres_cred" versao={1} onQuebrado={onQuebrado} onBusyChange={busy} />
  </QueryClientProvider>);
}
beforeEach(() => { onQuebrado.mockReset(); busy.mockReset(); mocks.invoke.mockReset().mockResolvedValue({ data: { success: true, acordo }, error: null }); });
afterEach(cleanup);
it('consulta sem quebra e cancelar a confirmação não envia', async () => {
  abrir(); fireEvent.click(await screen.findByRole('button', { name: 'Quebrar acordo na UME' }));
  await screen.findByRole('alertdialog');
  fireEvent.click(screen.getByRole('button', { name: /^Cancelar$/ }));
  expect(mocks.invoke).toHaveBeenCalledTimes(1); expect(onQuebrado).not.toHaveBeenCalled();
});
it('confirmar envia o CPF, credor e ID exatos uma vez e preserva parcela paga', async () => {
  abrir(); fireEvent.click(await screen.findByRole('button', { name: 'Quebrar acordo na UME' }));
  mocks.invoke.mockResolvedValueOnce({ data: { success: true, acordo: { ...acordo, status: 'DEFAULTED' } }, error: null });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar quebra na UME' }));
  await waitFor(() => expect(onQuebrado).toHaveBeenCalledTimes(1));
  expect(mocks.invoke).toHaveBeenLastCalledWith('ume-api-action', { body: { cpf: '10209136731', empresa: 'odres_cred', acao: 'quebrar_ultimo', renegotiationId: '123', confirmar: true } });
  expect(mocks.invoke).toHaveBeenCalledTimes(2);
  expect(screen.getByText(/Renegociação 123 • Quebrado/)).toBeInTheDocument();
  expect(screen.getByText(/1ª parcela:.*Pago/)).toBeInTheDocument();
});
it('acordo pago não oferece quebra', async () => {
  mocks.invoke.mockResolvedValue({ data: { success: true, acordo: { ...acordo, status: 'PAID' } }, error: null });
  abrir(); await screen.findByText(/Renegociação 123 • Pago/);
  expect(screen.queryByRole('button', { name: 'Quebrar acordo na UME' })).not.toBeInTheDocument();
});
it('recusa não afirma sucesso nem repete a quebra', async () => {
  abrir(); fireEvent.click(await screen.findByRole('button', { name: 'Quebrar acordo na UME' }));
  mocks.invoke.mockResolvedValueOnce({ data: { success: false, message: 'A UME não confirmou a quebra.' }, error: null });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar quebra na UME' }));
  await screen.findByText('A UME não confirmou a quebra.');
  expect(onQuebrado).not.toHaveBeenCalled();
  expect(mocks.invoke.mock.calls.filter(([, opts]) => opts.body.acao === 'quebrar_ultimo')).toHaveLength(1);
});