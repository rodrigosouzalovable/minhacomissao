import {describe,it,expect,vi} from 'vitest';
import {criarCacheCotas} from '../../supabase/functions/_shared/bm-cotas-cache';
import {carregarCotasBm,motivoBloqueioBm,OWNER_COTAS} from '../../supabase/functions/_shared/bm-cotas';
describe('cache de seleção não autoriza envios',()=>{
 it('reutiliza por 15 segundos e expira',async()=>{let now=0;const cache=criarCacheCotas<number>(15000,()=>now);const load=vi.fn(async()=>7);expect(await cache('ownerA:service',load)).toBe(7);now=14999;await cache('ownerA:service',load);expect(load).toHaveBeenCalledTimes(1);now=15000;await cache('ownerA:service',load);expect(load).toHaveBeenCalledTimes(2);});
 it('isola proprietário e contexto',async()=>{const cache=criarCacheCotas<number>();expect(await cache('A:service',async()=>1)).toBe(1);expect(await cache('B:service',async()=>2)).toBe(2);expect(await cache('A:caller',async()=>3)).toBe(3);});
 it('deduplica chamadas simultâneas',async()=>{const cache=criarCacheCotas<number>();const load=vi.fn(async()=>4);await Promise.all([cache('A',load),cache('A',load)]);expect(load).toHaveBeenCalledTimes(1);});
 it('não guarda falhas como saldo livre',async()=>{const cache=criarCacheCotas<number>();await expect(cache('A',async()=>{throw Error('erro')})).rejects.toThrow();expect(await cache('A',async()=>2)).toBe(2);});
 it('retorna mapas independentes e usa RPC restrita para o dono',async()=>{const rpc=vi.fn(async()=>({data:[{bm_id:'bm',tier_diario:10,enviados_24h:2}],error:null}));const db={rpc,supabaseUrl:'test-owner'};const a=await carregarCotasBm(db,OWNER_COTAS);a.clear();expect((await carregarCotasBm(db,OWNER_COTAS)).size).toBe(1);expect(rpc).toHaveBeenCalledTimes(1);expect(rpc.mock.calls[0]).toEqual(['meta_bm_cotas_owner',{p_owner:OWNER_COTAS}]);});
 it('mantém parceiros na RPC anterior sem cache',async()=>{const rpc=vi.fn(async()=>({data:[],error:null}));await carregarCotasBm({rpc},'parceiro');await carregarCotasBm({rpc},'parceiro');expect(rpc).toHaveBeenCalledTimes(2);expect(rpc.mock.calls[0]).toEqual(['meta_bm_uso_24h']);});
 it('bloqueia no limite e permite abaixo dele',()=>{const m=new Map([['bm',{bm_id:'bm',nome:'BM',tier_diario:2,tier_ilimitado:false,enviados_24h:2,restantes:0,instancias:1}]]);expect(motivoBloqueioBm(m,'bm')).toContain('esgotada');m.get('bm')!.enviados_24h=1;expect(motivoBloqueioBm(m,'bm')).toBe(null);});
 it('ausência de leitura bloqueia apenas a operação própria',()=>{expect(motivoBloqueioBm(new Map(),'bm',true)).toContain('indisponível');expect(motivoBloqueioBm(new Map(),'bm',false)).toBe(null)});
});
