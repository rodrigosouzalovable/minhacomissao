import {it,expect,vi,beforeEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {Discador3c} from '@/components/telefonia/Discador3c';
const m=vi.hoisted(()=>({permitido:true,admin:false,invoke:vi.fn()}));
vi.mock('@/hooks/useAuth',()=>({useAuth:()=>({user:{id:'operador'}})}));
vi.mock('@/components/telefonia/Telefonia3c',()=>({useTelefoniaAccess:()=>({ligar:m.permitido,configurar:m.admin})}));
vi.mock('@/components/inbox/meta/ConsultaUmeDialog',()=>({ConsultaUmeDialog:()=>null}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{functions:{invoke:m.invoke}}}));
function show(){render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><Discador3c onFicha={()=>{}}/></QueryClientProvider>);}
beforeEach(()=>{cleanup();m.permitido=true;m.admin=false;m.invoke.mockReset();m.invoke.mockResolvedValue({data:{ativo:false,config:null,vinculo:null,campanhas:[]}});});
it('operador não configura campanha nem envia contatos e iniciar permanece desativado',async()=>{show();expect(screen.getByRole('button',{name:'Iniciar discador'})).toBeDisabled();await screen.findByText(/Seu administrador precisa vincular/);expect(screen.queryByRole('button',{name:'Salvar campanha'})).toBeNull();expect(screen.queryByRole('button',{name:'Enviar carteira para a 3C Plus'})).toBeNull();expect(m.invoke).toHaveBeenCalledTimes(1);});
it('acesso negado não renderiza nem consulta dados',()=>{m.permitido=false;show();expect(screen.queryByRole('button')).toBeNull();expect(m.invoke).not.toHaveBeenCalled();});
it('não consulta carteira automaticamente; prévia requer clique',async()=>{show();await screen.findByText(/Seu administrador precisa vincular/);expect(m.invoke).toHaveBeenCalledTimes(1);m.invoke.mockResolvedValueOnce({data:{itens:[],proximo:'00000000004',examinados:50,fim:false,total_base:100}});fireEvent.click(screen.getByRole('button',{name:'Conferir carteira'}));await screen.findByText(/Nenhum telefone liberado nesta página/);expect(screen.getByRole('button',{name:'Próxima página'})).toBeEnabled();expect(m.invoke).toHaveBeenLastCalledWith('discador-3c',{body:{acao:'carteira',depois:''}});});
