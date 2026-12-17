import { OWNER } from './regras.ts';
import { provider } from './provider.ts';
import { contatosMailing, listasSeguras, resultadoMailing } from './mailing.ts';
export async function enviarLote(own:any,server:any) {
 const {data:cfg,error:ce}=await own.from('discador_3c_config').select('campanha_id,lista_id').eq('owner_id',OWNER).maybeSingle();
 if(ce||!cfg?.lista_id) throw new Error('Salve uma campanha e uma lista antes de enviar.');
 const listas=listasSeguras((await provider(`/campaigns/mailing-lists?campaign=${cfg.campanha_id}`)).data,cfg.campanha_id);
 if(!listas.some(l=>l.id===cfg.lista_id)) throw new Error('A lista não está mais disponível nesta campanha.');
 const {error:ie}=await server.from('discador_3c_importacoes').upsert({owner_id:OWNER,campanha_id:cfg.campanha_id,lista_id:cfg.lista_id},{onConflict:'owner_id,campanha_id,lista_id',ignoreDuplicates:true});
 if(ie) throw new Error('Não foi possível registrar o envio.');
 const {data:encontrado,error:je}=await server.from('discador_3c_importacoes').select('*').eq('owner_id',OWNER).eq('campanha_id',cfg.campanha_id).eq('lista_id',cfg.lista_id).single();
 if(je) throw new Error('Não foi possível consultar o lote.');
 if(encontrado.estado==='concluido') return {importacao:encontrado,fim:true};
 const {data:job,error:re}=await server.rpc('discador_3c_reservar_snapshot',{p_id:encontrado.id});
 if(re||!job) throw new Error('Há um lote em andamento ou que exige conferência na 3C Plus. Não será reenviado automaticamente.');
 try {
  const {data:pagina,error:pe}=await own.rpc('discador_3c_carteira',{p_depois:job.cursor_cpf,p_limite:100});
  if(pe||!Array.isArray(pagina?.itens)) throw new Error('A carteira não pôde ser consultada; o cursor foi preservado.');
  const contatos=contatosMailing(pagina.itens);
  const {data:liberados,error:de}=await server.rpc('discador_3c_reservar_destinos',{p_id:job.id,p_contatos:contatos});
  if(de||!Array.isArray(liberados)) throw new Error('Não foi possível reservar os telefones; nenhum novo envio foi solicitado.');
  let contagem={importados:0,filtrados:0};
  if(liberados.length) {
   // Persisted reservation precedes the financial/phone-side effect. No automatic retry.
   const out=await provider(`/campaigns/${cfg.campanha_id}/lists/${cfg.lista_id}/mailing.json?return_data=true`,'POST',liberados);
   contagem=resultadoMailing(out.data,liberados.length);
  }
  const {data:final,error:fe}=await server.from('discador_3c_importacoes').update({
   cursor_cpf:pagina.proximo??job.cursor_cpf,estado:pagina.fim?'concluido':'pronto',
   importados:job.importados+contagem.importados,filtrados:job.filtrados+contagem.filtrados,
   examinados:job.examinados+pagina.examinados,atualizado_em:new Date().toISOString(),
  }).eq('id',job.id).eq('estado','enviando').select('*').single();
  if(fe) throw new Error('Envio possivelmente aceito. Confira a lista antes de continuar.');
  return {importacao:final,fim:pagina.fim};
 } catch(e) {
  const {error}=await server.from('discador_3c_importacoes').update({estado:'conferir',atualizado_em:new Date().toISOString()}).eq('id',job.id);
  if(error) console.error('Discador: lote permanece reservado para conferência');
  throw e;
 }
}