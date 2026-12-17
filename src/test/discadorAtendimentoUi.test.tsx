import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {render,screen,cleanup,waitFor,fireEvent,act} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {DiscadorAtendimento3c,receberFichaAutomaticamente} from '@/components/telefonia/DiscadorAtendimento3c';
const m=vi.hoisted(()=>({permitido:true,row:null as any,read:vi.fn(),channel:vi.fn(),remove:vi.fn(),on:vi.fn(),subscribe:vi.fn()}));
vi.mock('@/hooks/useAuth',()=>({useAuth:()=>({user:{id:'operador'}})}));
vi.mock('@/components/telefonia/Telefonia3c',()=>({useTelefoniaAccess:()=>({ligar:m.permitido})}));
vi.mock('@/components/inbox/meta/ConsultaUmeDialog',()=>({ConsultaUmeDialog:({open,cpfInicial}:any)=>open?<div>Calculadora {cpfInicial}</div>:null}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:(table:string)=>({select:()=>({eq:()=>({maybeSingle:table==='telefonia_3c_vinculos'?async()=>({data:{agente_nome:'Operador',ramal:1001}}):m.read})})}),channel:m.channel,removeChannel:m.remove}}));
beforeEach(()=>{cleanup();m.permitido=true;m.row=null;m.read.mockReset();m.channel.mockReset();m.on.mockReset();m.remove.mockReset();m.subscribe.mockReset();m.read.mockImplementation(async()=>({data:m.row}));const chain={on:m.on,subscribe:m.subscribe};m.channel.mockReturnValue(chain);m.on.mockReturnValue(chain);m.subscribe.mockImplementation((fn:any)=>{fn('SUBSCRIBED');return chain;});});
function show(ativo=true){const ficha=vi.fn(),at=vi.fn();const view=render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><DiscadorAtendimento3c ativo={ativo} onAtivo={at} onFicha={ficha}/></QueryClientProvider>);return {ficha,at,...view};}
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('recebe a chamada mesmo quando o CobMais já abre em segundo plano',async()=>{
 vi.spyOn(document,'hidden','get').mockReturnValue(true);
 m.row={user_id:'operador',chamada_id:'segundo-plano',cpf:'70112771459',conectado_em:new Date().toISOString()};
 const v=show();
 await screen.findByText('Calculadora 70112771459');
 expect(v.ficha).toHaveBeenCalledWith('70112771459');
 expect(m.channel).toHaveBeenCalledOnce();
 expect(m.remove).not.toHaveBeenCalled();
});
it('mantém a conexão e abre a ficha durante evento em segundo plano sem duplicar ao retornar',async()=>{
 const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(false);
 const v=show();await screen.findByText('Ficha automática: Ativa');
 await act(async()=>{hidden.mockReturnValue(true);document.dispatchEvent(new Event('visibilitychange'));});
 expect(m.remove).not.toHaveBeenCalled();
 m.row={user_id:'operador',chamada_id:'chamada-oculta',cpf:'70112771459',conectado_em:new Date().toISOString()};
 const evento=m.on.mock.calls.find(c=>c[1].event==='UPDATE')![2];
 await act(async()=>{evento();});
 await screen.findByText('Calculadora 70112771459');
 expect(v.ficha).toHaveBeenCalledOnce();
 await act(async()=>{hidden.mockReturnValue(false);document.dispatchEvent(new Event('visibilitychange'));});
 expect(m.channel).toHaveBeenCalledOnce();expect(v.ficha).toHaveBeenCalledOnce();
});
it('respeita a desativação manual mesmo em segundo plano',()=>{
 vi.spyOn(document,'hidden','get').mockReturnValue(true);
 show(false);expect(m.channel).not.toHaveBeenCalled();expect(m.read).not.toHaveBeenCalled();
});
it('somente se conecta quando operador opta por receber fichas',()=>{show(false);expect(m.channel).not.toHaveBeenCalled();expect(m.read).not.toHaveBeenCalled();});
it('abre CobMais recebendo fichas sem precisar de ativação manual',async()=>{show(receberFichaAutomaticamente(null));await screen.findByText('Ficha automática: Ativa');expect(m.channel).toHaveBeenCalledOnce();});
it('respeita a pausa explícita do operador na URL',()=>{show(receberFichaAutomaticamente('0'));expect(m.channel).not.toHaveBeenCalled();expect(m.read).not.toHaveBeenCalled();});
it('parceiro/Amaral não consulta nem assina chamadas',()=>{m.permitido=false;show();expect(screen.queryByRole('button')).toBeNull();expect(m.channel).not.toHaveBeenCalled();expect(m.read).not.toHaveBeenCalled();});
it('filtra assinatura pelo usuário atual e remove ao sair',async()=>{const v=show();await screen.findByText('Ficha automática: Ativa');expect(m.on).toHaveBeenCalledWith('postgres_changes',expect.objectContaining({filter:'user_id=eq.operador'}),expect.any(Function));v.unmount();expect(m.remove).toHaveBeenCalledTimes(1);});
it('abre ficha e calculadora apenas para chamada recente do operador',async()=>{m.row={user_id:'operador',chamada_id:'c1',cpf:'70112771459',conectado_em:new Date().toISOString()};const v=show();await screen.findByText('Calculadora 70112771459');expect(v.ficha).toHaveBeenCalledOnce();expect(v.ficha).toHaveBeenCalledWith('70112771459');});
it('não abre a ficha de outro operador',async()=>{m.row={user_id:'outro',chamada_id:'c1',cpf:'70112771459',conectado_em:new Date().toISOString()};const v=show();await waitFor(()=>expect(m.read).toHaveBeenCalled());expect(v.ficha).not.toHaveBeenCalled();});
it('não reabre chamada antiga ao ativar atendimento',async()=>{m.row={user_id:'operador',chamada_id:'antiga',cpf:'70112771459',conectado_em:new Date(Date.now()-120000).toISOString()};const v=show();await waitFor(()=>expect(m.read).toHaveBeenCalled());expect(v.ficha).not.toHaveBeenCalled();});
it('botão de recebimento não faz login ou dispara chamada',()=>{const v=show(false);fireEvent.click(screen.getByRole('button',{name:'Ativar ficha automática'}));expect(v.at).toHaveBeenCalledWith(true);expect(m.read).not.toHaveBeenCalled();});