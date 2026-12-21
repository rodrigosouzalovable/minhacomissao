import { conferirCredorLembrete } from '../_shared/novo-mundo-lembrete.ts';
import { requireCaller, asCaller, resolverInstanciaUazapi, mask } from '../_shared/auth-guard.ts';
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function sendViaUazapi(serverUrl: string, instanceToken: string, telefone: string, mensagem: string, replyId?: string | null) {
  const cleanUrl = serverUrl.replace(/\/+$/, '');
  const endpoints = [
    `${cleanUrl}/send/text`,
    `${cleanUrl}/message/sendText`,
    `${cleanUrl}/sendText`,
  ];

  const baseBody: Record<string, unknown> = { number: telefone, text: mensagem };
  if (replyId) {
    baseBody.replyid = replyId;
    baseBody.quoted = replyId;
  }

  let lastError = null;
  for (const url of endpoints) {
    console.log(`Tentando endpoint: ${url}`, replyId ? `(reply to ${replyId})` : '');
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'token': instanceToken },
      body: JSON.stringify(baseBody),
    });
    const data = await response.json();
    console.log(`Resposta de ${url}:`, JSON.stringify(data));
    if (response.ok) return data;
    
    // If the endpoint responded with a real UAZAPI error (not 405 Method Not Allowed),
    // it means the endpoint is correct but the request itself failed (e.g. number not on WhatsApp)
    if (response.status !== 405) {
      const errMsg = (typeof data?.message === 'string' && data.message)
        || (typeof data?.error === 'string' && data.error)
        || 'Erro UAZAPI';
      throw new Error(errMsg);
    }
    
    lastError = data;
    console.log(`Endpoint ${url} falhou com status ${response.status}`);
  }
  const errorMsg = lastError?.message || lastError?.error || '';
  if (errorMsg.toLowerCase().includes('invalid token') || errorMsg.toLowerCase().includes('unauthorized')) {
    throw new Error('Token UAZAPI inválido. Verifique as credenciais da instância.');
  }
  throw new Error(errorMsg || 'Nenhum endpoint UAZAPI funcionou');
}

async function resolveInstanciaId(supabase: any, instanciaId: string | null, serverUrl: string | null, instanceToken: string | null): Promise<string | null> {
  if (instanciaId) return instanciaId;
  if (!serverUrl || !instanceToken) return null;
  
  const { data: inst } = await supabase
    .from('user_whatsapp_instances')
    .select('id')
    .eq('server_url', serverUrl)
    .eq('instance_token', instanceToken)
    .limit(1)
    .maybeSingle();
  
  return inst?.id || null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  const __caller = await requireCaller(req, { user: 'any' });
  if (__caller instanceof Response) return __caller;

  try {
    const { telefone, mensagem, uazapi_server_url, uazapi_instance_token, instancia_id, quoted, pagamento_id } = await req.json();
    
    const tokenSuffix = uazapi_instance_token ? uazapi_instance_token.slice(-8) : 'global';
    console.log('Recebendo requisição para enviar WhatsApp:', { telefone: mask(telefone), instance: tokenSuffix });

    if (pagamento_id != null) {
      const bloqueio = await conferirCredorLembrete(asCaller(__caller), pagamento_id);
      if (bloqueio) return new Response(JSON.stringify({ success: false, error: bloqueio }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (!telefone) throw new Error('Telefone não informado');

    const telefoneFormatado = telefone.replace(/\D/g, '');
    const telefoneCompleto = telefoneFormatado.startsWith('55') 
      ? telefoneFormatado 
      : `55${telefoneFormatado}`;

    console.log('Telefone formatado:', mask(telefoneCompleto));

    // Use provided credentials or fall back to global UAZAPI secrets
    const __inst = await resolverInstanciaUazapi(__caller, uazapi_server_url, uazapi_instance_token);
    if (!__inst.ok) {
      return new Response(JSON.stringify({ success: false, error: __inst.error }), { status: __inst.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const serverUrl = __inst.serverUrl;
    const instanceToken = __inst.instanceToken;

    if (!serverUrl || !instanceToken) {
      throw new Error('Credenciais UAZAPI não configuradas');
    }

    const data = await sendViaUazapi(serverUrl, instanceToken, telefoneCompleto, mensagem, quoted?.id || null);

    // --- INBOX: Salvar mensagem enviada no histórico ---
    try {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseKey);
      const agora = new Date().toISOString();

      const resolvedId = await resolveInstanciaId(supabase, instancia_id, serverUrl, instanceToken);

      if (resolvedId) {
        // Find existing contact to use the correct phone format
        // IMPORTANT: usar .limit(1) ao invés de .maybeSingle() — quando há mais de um contato
        // com o mesmo sufixo, maybeSingle retorna null e cria contato duplicado.
        const suffix = telefoneCompleto.slice(-8);
        const { data: existingContacts } = await supabase
          .from('whatsapp_contatos')
          .select('id, telefone')
          .eq('instancia_id', resolvedId)
          .like('telefone', `%${suffix}`)
          .order('ultima_mensagem_em', { ascending: false, nullsFirst: false })
          .limit(1);
        const existingContact = existingContacts && existingContacts.length > 0 ? existingContacts[0] : null;

        const telefoneParaSalvar = existingContact?.telefone || telefoneCompleto;

        // Extract WhatsApp message ID from UAZAPI response (normaliza prefixo "<numero>:")
        const rawWaId = data?.key?.id || data?.id || data?.messageId || data?.message?.id || null;
        const whatsappMsgId = rawWaId
          ? (String(rawWaId).includes(':') ? String(rawWaId).split(':').pop() || null : String(rawWaId))
          : null;

        const payload = {
          instancia_id: resolvedId,
          telefone_remoto: telefoneParaSalvar,
          conteudo: mensagem,
          direcao: 'saida' as const,
          timestamp_msg: agora,
          lida: true,
          whatsapp_msg_id: whatsappMsgId,
          quoted_msg_id: quoted?.id || null,
          quoted_conteudo: quoted?.conteudo ? String(quoted.conteudo).slice(0, 500) : null,
          quoted_direcao: quoted?.direcao || null,
          status_envio: 'enviada',
        };

        if (whatsappMsgId) {
          const { error: upErr } = await supabase.from('whatsapp_mensagens').upsert(payload, {
            onConflict: 'instancia_id,whatsapp_msg_id',
            ignoreDuplicates: true,
          });
          if (upErr) console.error('[INBOX] upsert saída erro:', upErr.message);
        } else {
          const { error: insErr } = await supabase.from('whatsapp_mensagens').insert(payload);
          if (insErr) console.error('[INBOX] insert saída erro:', insErr.message);
        }

        if (existingContact) {
          await supabase.from('whatsapp_contatos').update({
            ultima_mensagem: mensagem.slice(0, 200),
            ultima_mensagem_em: agora,
          }).eq('id', existingContact.id);
        } else {
          await supabase.from('whatsapp_contatos').insert({
            instancia_id: resolvedId,
            telefone: telefoneCompleto,
            ultima_mensagem: mensagem.slice(0, 200),
            ultima_mensagem_em: agora,
            nao_lido: 0,
          });
        }

        console.log(`[INBOX] Mensagem de saída salva para ${mask(telefoneCompleto)}`);
      }
    } catch (inboxErr) {
      console.error('[INBOX] Erro ao salvar msg de saída:', inboxErr);
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Erro na função send-whatsapp:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
    const lower = errorMessage.toLowerCase();
    const isWhatsAppError = lower.includes('not on whatsapp') || lower.includes('não está no whatsapp');
    const isDisconnected = lower.includes('disconnected') || lower.includes('desconectad');
    const fallback = isWhatsAppError || isDisconnected;
    return new Response(JSON.stringify({ success: false, error: errorMessage, fallback }), {
      status: fallback ? 200 : 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
