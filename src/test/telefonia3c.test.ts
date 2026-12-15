import { describe, it, expect } from 'vitest';
import { telefoneBrasil, pertenceAosTelefones, bloqueiaLigacao, agentesSeguros, CPF_BLOQUEADO } from '../../supabase/functions/telefonia-3c/regras';
describe('Telefonia individual 3C Plus',()=>{
  it('normaliza telefone brasileiro com DDI sem perder DDD',()=>expect(telefoneBrasil('+55 (62) 98269-0775')).toBe('62982690775'));
  it('recusa telefone incompleto antes de chamar o serviço',()=>expect(()=>telefoneBrasil('82690775')).toThrow());
  it('recusa número internacional',()=>expect(()=>telefoneBrasil('+1 305 555 123456')).toThrow());
  it('aceita telefone autorizado pelo sufixo mesmo com nono dígito',()=>expect(pertenceAosTelefones('62982690775',['6282690775'])).toBe(true));
  it('recusa telefone de outra ficha',()=>expect(pertenceAosTelefones('62982690775',['62999991234'])).toBe(false));
  it('blacklist impede ligação',()=>expect(bloqueiaLigacao('blacklist')).toBe(true));
  it('não titular impede ligação',()=>expect(bloqueiaLigacao('nao_cliente')).toBe(true));
  it('não ter WhatsApp não impede telefonia',()=>expect(bloqueiaLigacao('sem_whatsapp')).toBe(false));
  it('telefone sem supressão pode passar esta verificação',()=>expect(bloqueiaLigacao(null)).toBe(false));
  it('preserva o CPF com bloqueio total escolhido pelo proprietário',()=>expect(CPF_BLOQUEADO).toBe('01694121720'));
  it('apenas agentes ativos com ramal entram nas opções e credenciais não saem',()=>expect(agentesSeguros([
    {id:1,name:'Ana',active:1,extension:{extension_number:1001},extension_password:'segredo'},
    {id:2,name:'Bia',active:0,extension:{extension_number:1002}},
    {id:3,name:'Carlos',active:1,extension:{extension_number:0}},
  ])).toEqual([{id:1,nome:'Ana',ramal:1001}]));
});
