import type {} from '../_shared/ai-gateway/models.d.ts';
import { streamResponse } from 'npm:@lovable.dev/ai-gateway@0.4.1';
import { z } from 'npm:zod@3';
import { INSTRUCOES, type Contexto, type Escolha } from './regras.ts';
export const EscolhaSchema=z.object({qualificacao_id:z.string(),motivos:z.array(z.string()).max(3),confianca:z.number().min(0).max(1),evidencia:z.string().max(500)});
export async function classificarModelo(c: Contexto): Promise<Escolha> {
 const stream=await streamResponse({model:'openai/gpt-6-astra',instructions:INSTRUCOES,reasoning:{effort:'low'},max_output_tokens:1400,
 input:[{role:'user',content:JSON.stringify({catalogo:c.catalogo,financeiras:c.financeiras,mensagens:c.mensagens.map(m=>({direcao:m.direcao,texto:m.texto,tipo:m.tipo_conteudo}))})}],
 text:{format:{type:'json_schema',name:'qualificacao_conversa',strict:true,schema:{type:'object',properties:{qualificacao_id:{type:'string'},motivos:{type:'array',items:{type:'string'}},confianca:{type:'number'},evidencia:{type:'string'}},required:['qualificacao_id','motivos','confianca','evidencia'],additionalProperties:false}}}});
 let texto=''; let concluido=false;
 for await (const e of stream) {
  if(e.type==='response.output_text.delta') texto+=e.delta;
  if(e.type==='response.completed') concluido=true;
 }
 if(!concluido) throw new Error('Classificação incompleta; resultado não aplicado');
 return EscolhaSchema.parse(JSON.parse(texto));
}
