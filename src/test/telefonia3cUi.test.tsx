import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Ligar3c, ConfigurarTelefonia3c } from '@/components/telefonia/Telefonia3c';
const mocks = vi.hoisted(()=>({invoke:vi.fn(),admin:false}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{functions:{invoke:mocks.invoke}}}));
vi.mock('@/hooks/useAuth',()=>({useAuth:()=>({user:{id:'operador'}})}));
vi.mock('@/hooks/useUserRole',()=>({useUserRole:()=>({isAdmin:mocks.admin})}));
function show(el:React.ReactNode) {return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}>{el}</QueryClientProvider>);}
beforeEach(()=>{cleanup();mocks.invoke.mockReset();mocks.admin=false;});
describe('Controles seguros de ligação',()=>{
 it('funcionário não configura ramais',()=>{show(<ConfigurarTelefonia3c/>);expect(screen.queryByRole('button',{name:'Ramais 3C Plus'})).toBeNull();});
 it('admin pode abrir configuração',()=>{mocks.admin=true;show(<ConfigurarTelefonia3c/>);expect(screen.getByRole('button',{name:'Ramais 3C Plus'})).toBeEnabled();});
 it('número bloqueado não abre ligação',()=>{show(<Ligar3c telefone="62999990000" origem="cobmais" cpf="12345678909" bloqueado/>);expect(screen.getByRole('button',{name:'Ligar 3C'})).toBeDisabled();expect(mocks.invoke).not.toHaveBeenCalled();});
 it('sem vínculo não pode confirmar',async()=>{
 mocks.invoke.mockResolvedValue({data:{admin:false,vinculo:null}});
 show(<Ligar3c telefone="62999990000" origem="inbox" contatoId="conversa"/>);
 fireEvent.click(screen.getByRole('button',{name:'Ligar 3C'}));
 expect(await screen.findByRole('button',{name:'Confirmar ligação'})).toBeDisabled();
 expect(mocks.invoke).toHaveBeenCalledTimes(1);
 });
 it('só chama após confirmar e não repete aceite',async()=>{
 mocks.invoke.mockResolvedValueOnce({data:{admin:false,vinculo:{agente_nome:'Agente',ramal:1001}}}).mockResolvedValueOnce({data:{success:true,mensagem:'Aceita'}});
 show(<Ligar3c telefone="62999990000" origem="inbox" contatoId="conversa"/>);
 fireEvent.click(screen.getByRole('button',{name:'Ligar 3C'}));
 const confirm=await screen.findByRole('button',{name:'Confirmar ligação'});
 expect(mocks.invoke).toHaveBeenCalledTimes(1);
 fireEvent.click(confirm);
 await waitFor(()=>expect(screen.queryByRole('button',{name:'Confirmar ligação'})).toBeNull());
 expect(mocks.invoke).toHaveBeenLastCalledWith('telefonia-3c',{body:{acao:'ligar',origem:'inbox',telefone:'62999990000',contato_id:'conversa',cpf:undefined}});
 expect(mocks.invoke).toHaveBeenCalledTimes(2);
 });
});
