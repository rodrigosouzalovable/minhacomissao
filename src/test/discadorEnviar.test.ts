import {beforeEach,it,expect,vi} from 'vitest';
import {enviarLote} from '../../supabase/functions/discador-3c/enviar';
const m=vi.hoisted(()=>({provider:vi.fn(),rpc:vi.fn(),updates:[] as any[],pagina:vi.fn(),selected:null as any}));
function anyJob(){return {id:'job',estado:'pronto',cursor_cpf:'',importados:0,filtrados:0,examinados:0};}
vi.mock('../../supabase/functions/discador-3c/provider.ts',()=>({provider:m.provider}));
const own={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{campanha_id:2,lista_id:3}})})})}),rpc:m.pagina};
function chain(value:any){const q:any={eq:()=>q,select:()=>q,single:async()=>({data:value})};return q;}
const server={rpc:m.rpc,from:()=>({upsert:async()=>({error:null}),select:()=>chain(m.selected),update:(v:any)=>{m.updates.push(v);return chain({...v,id:'job'});}})};
beforeEach(()=>{m.provider.mockReset();m.rpc.mockReset();m.pagina.mockReset();m.updates=[];m.selected=anyJob();
 m.provider.mockImplementation(async(path:string)=>path.includes('mailing-lists')?{data:[{id:2,lists:{active:[{id:3,name:'Lista'}]}}]}:{data:{imported:{quantity:1},filtered:{quantity:0}}});
 m.rpc.mockImplementation(async(name:string,p:any)=>name==='discador_3c_reservar_snapshot'?{data:{...anyJob(),cursor_cpf:'00000000001',importados:7,filtrados:2,examinados:100}}:{data:p.p_contatos});
 m.pagina.mockResolvedValue({data:{itens:[{cpf:'70112771459',nome:'Cliente',carteira:'201845262',telefones:['62981234567']}],proximo:'70112771459',examinados:1,fim:true}});
});
it('envia exatamente ao destino validado e usa o snapshot reservado',async()=>{
 const r=await enviarLote(own,server);expect(r.fim).toBe(true);
 expect(m.pagina).toHaveBeenCalledWith('discador_3c_carteira',{p_depois:'00000000001',p_limite:100});
 expect(m.provider).toHaveBeenLastCalledWith('/campaigns/2/lists/3/mailing.json?return_data=true','POST',[{phone:'5562981234567',identifier:'70112771459',data:{nome:'Cliente',credor:'UME'}}]);
 expect(m.updates[0]).toMatchObject({estado:'concluido',importados:8,filtrados:2,examinados:101,cursor_cpf:'70112771459'});
});
it('falha inconclusiva preserva reserva, não tenta novamente e pede conferência',async()=>{
 m.provider.mockImplementation(async(path:string)=>{if(path.includes('mailing-lists'))return {data:[{id:2,lists:{active:[{id:3,name:'Lista'}]}}]};throw new Error('Timeout');});
 await expect(enviarLote(own,server)).rejects.toThrow('Timeout');
 expect(m.provider.mock.calls.filter(c=>c[1]==='POST')).toHaveLength(1);expect(m.updates).toEqual([expect.objectContaining({estado:'conferir'})]);
});
it('reserva recusada nunca envia nem carrega a carteira',async()=>{
 m.rpc.mockResolvedValue({data:null});await expect(enviarLote(own,server)).rejects.toThrow('lote em andamento');expect(m.pagina).not.toHaveBeenCalled();expect(m.provider.mock.calls.filter(c=>c[1]==='POST')).toHaveLength(0);
});
it('lote já concluído não reenvia a carteira',async()=>{
 m.selected={...anyJob(),estado:'concluido'};expect((await enviarLote(own,server)).fim).toBe(true);expect(m.rpc).not.toHaveBeenCalled();
});