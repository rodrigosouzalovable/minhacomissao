// Never infer an agent by name or a CPF from arbitrary phone-like fields.
export function extrairChamadaConectada(payload:unknown,agora=Date.now()) {
 const p=payload as any;
 const e=p?.['call-was-connected'];
 if(!e||typeof e!=='object') return null;
 const agent=Number(e.agent?.id),campaign=Number(e.campaignId??e.campaign_id??e.call?.campaign_id);
 const call=String(e.call?.id??e.call?._id??'');
 const phone=String(e.mailing?.phone??e.call?.phone??'').replace(/\D/g,'');
 const cpf=String(e.mailing?.identifier??'').replace(/\D/g,'');
 const raw=e.call?.call_timestamp?.connected_time??e.call?.connected_time;
 const time=typeof raw==='number'||/^\d+(\.\d+)?$/.test(String(raw))?Number(raw)*(Number(raw)<1e12?1000:1):Date.parse(String(raw??''));
 // A missing timestamp must not turn a replay into a new connected call.
 if(!Number.isSafeInteger(agent)||agent<=0||!Number.isSafeInteger(campaign)||campaign<=0||!call||call.length>150
  ||!/^\d{10,15}$/.test(phone)||!/^\d{11}$/.test(cpf)||cpf==='01694121720'
  ||!Number.isFinite(time)||time>agora+30_000||agora-time>90_000) return null;
 return {agent,campaign,call,phone,cpf,time:new Date(time).toISOString()};
}
export async function registrarChamadaDiscador(db:any,payload:unknown) {
 const c=extrairChamadaConectada(payload);
 if(!c) return;
 const OWNER='ee649720-b8ce-47a2-859e-100a3a9ae6bb';
 const [{data:cfg,error:ce},{data:v,error:ve}]=await Promise.all([
  db.from('discador_3c_config').select('campanha_id,lista_id').eq('owner_id',OWNER).maybeSingle(),
  db.from('telefonia_3c_vinculos').select('user_id,agente_id').eq('agente_id',c.agent).maybeSingle(),
 ]);
 if(ce||ve) throw new Error('Configuração de chamada indisponível');
 if(!cfg?.lista_id||cfg.campanha_id!==c.campaign||!v) return;
 const {data:job,error:je}=await db.from('discador_3c_importacoes').select('id').eq('owner_id',OWNER).eq('campanha_id',c.campaign).eq('lista_id',cfg.lista_id).maybeSingle();
 if(je) throw new Error('Importação de chamada indisponível');
 if(!job) return;
 const [{data:destino,error:de},{data:s,error:se}]=await Promise.all([
  db.from('discador_3c_destinos').select('cpf').eq('importacao_id',job.id).eq('telefone_sufixo',c.phone.slice(-8)).maybeSingle(),
  db.from('meta_destinatario_supressao').select('categoria').eq('telefone_sufixo',c.phone.slice(-8)).neq('categoria','sem_whatsapp').limit(1),
 ]);
 if(de||se) throw new Error('Verificação de chamada indisponível');
 if(!destino||destino.cpf!==c.cpf||s?.length) return;
 const {error}=await db.rpc('discador_3c_atualizar_chamada',{p_user:v.user_id,p_agente:c.agent,p_chamada:c.call,p_cpf:c.cpf,p_campanha:c.campaign,p_conectado:c.time});
 if(error) throw new Error('Não foi possível gravar a chamada do operador');
}