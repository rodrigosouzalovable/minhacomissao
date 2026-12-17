import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {ErroTimeout3c,ehTimeout3c,provider,TIMEOUT_3C_MS} from '../../supabase/functions/discador-3c/provider';

beforeEach(()=>{
 vi.stubGlobal('Deno',{env:{get:()=>'valor-de-teste'}});
 vi.stubGlobal('fetch',vi.fn());
});
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});

describe('conexão do Discador com a 3C Plus',()=>{
 it('tolera respostas lentas por até 30 segundos',async()=>{
  const timeout=vi.spyOn(AbortSignal,'timeout').mockReturnValue(new AbortController().signal);
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({status:200,data:[]}),{status:200,headers:{'Content-Type':'application/json'}}));
  await provider('/campaigns');
  expect(timeout).toHaveBeenCalledWith(TIMEOUT_3C_MS);
  expect(TIMEOUT_3C_MS).toBe(30000);
 });
 it('substitui Signal timed out por orientação compreensível e segura',async()=>{
  vi.mocked(fetch).mockRejectedValue(new DOMException('Signal timed out.','TimeoutError'));
  const chamada=provider('/campaigns/2/lists/3/mailing.json?return_data=true','POST',[]);
  await expect(chamada).rejects.toBeInstanceOf(ErroTimeout3c);
  await expect(chamada).rejects.toThrow('o lote ficou pausado para conferência, sem reenvio automático');
  await expect(chamada).rejects.not.toThrow('Signal timed out');
 });
 it('reconhece as formas de timeout sem classificar outros erros como demora',()=>{
  expect(ehTimeout3c(new DOMException('Signal timed out.','TimeoutError'))).toBe(true);
  expect(ehTimeout3c(new DOMException('Aborted','AbortError'))).toBe(true);
  expect(ehTimeout3c(new Error('3C Plus (422): recusado'))).toBe(false);
 });
});
