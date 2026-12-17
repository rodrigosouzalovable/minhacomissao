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
it('mostra a orientação da 3C Plus e interrompe o andamento sem fingir que o cursor avançou',async()=>{
 m.admin=true;let envios=0;
 const mensagem='A 3C Plus demorou mais de 30 segundos para responder. Se estava enviando a carteira, o lote ficou pausado para conferência, sem reenvio automático.';
 m.invoke.mockImplementation(async(_nome,args:{body:{acao:string}})=>{
  const acao=args.body.acao;
  if(acao==='config')return {data:{ativo:false,config:{campanha_id:2,campanha_nome:'Campanha',lista_id:3},vinculo:null,campanhas:[]}};
  if(acao==='listas')return {data:{listas:[{id:3,nome:'cobmais'}]}};
  if(acao==='eventos')return {data:{cadastrado:true,ultimo:null}};
  if(acao==='progresso')return {data:{importacoes:[]}};
  if(acao==='enviar'){
   envios++;
   if(envios===1)return {data:{importacao:{estado:'pronto',importados:1,filtrados:0,examinados:100},fim:true}};
   return {error:Object.assign(new Error('Edge function returned 504'),{context:new Response(JSON.stringify({error:mensagem}),{status:504,headers:{'Content-Type':'application/json'}})})};
  }
  throw new Error(`Ação inesperada: ${acao}`);
 });
 const confirmar=vi.spyOn(window,'confirm').mockReturnValue(true);
 show();const enviar=await screen.findByRole('button',{name:'Enviar carteira para a 3C Plus'});
 fireEvent.click(enviar);await screen.findByText(/1 importados · 0 filtrados/);
 fireEvent.click(enviar);expect((await screen.findAllByText(mensagem)).length).toBeGreaterThan(0);
 expect(screen.getByText(/Envio interrompido; confira o andamento salvo antes de continuar/)).toBeInTheDocument();
 expect(m.invoke.mock.calls.filter(([,args])=>args.body.acao==='enviar')).toHaveLength(2);
 confirmar.mockRestore();
});
