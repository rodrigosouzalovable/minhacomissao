import { conferirCredorLembrete } from '../_shared/novo-mundo-lembrete.ts';
import { requireCaller, asCaller, resolverInstanciaUazapi, mask } from '../_shared/auth-guard.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  const __caller = await requireCaller(req, { user: 'any' });
  if (__caller instanceof Response) return __caller;

  try {
    const { telefone, texto, choices, footerText, uazapi_server_url, uazapi_instance_token, instancia_id, pagamento_id } = await req.json();

    if (pagamento_id != null) {
      const bloqueio = await conferirCredorLembrete(asCaller(__caller), pagamento_id);
      if (bloqueio) return new Response(JSON.stringify({ success: false, error: bloqueio }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (!telefone) throw new Error('Telefone não informado');
    if (!texto) throw new Error('Texto não informado');
    if (!choices || !Array.isArray(choices) || choices.length === 0) throw new Error('Botões não configurados');
    if (choices.length > 3) throw new Error('Máximo de 3 botões permitidos');

    const __inst = await resolverInstanciaUazapi(__caller, uazapi_server_url, uazapi_instance_token);
    if (!__inst.ok) {
      return new Response(JSON.stringify({ success: false, error: __inst.error }), { status: __inst.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const serverUrl = __inst.serverUrl;
    const instanceToken = __inst.instanceToken;

    if (!serverUrl || !instanceToken) {
      throw new Error('Credenciais UAZAPI não configuradas');
    }

    const telefoneFormatado = telefone.replace(/\D/g, '');
    const telefoneCompleto = telefoneFormatado.startsWith('55')
      ? telefoneFormatado
      : `55${telefoneFormatado}`;

    const cleanUrl = serverUrl.replace(/\/+$/, '');
    const endpoint = `${cleanUrl}/send/menu`;
    const body = {
      number: telefoneCompleto,
      type: 'button',
      text: texto,
      choices,
      footerText: footerText || 'Escolha uma opção',
    };

    console.log(`Enviando botões para ${mask(telefoneCompleto)} via ${endpoint}`);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: instanceToken },
      body: JSON.stringify(body),
    });

    const rawText = await response.text();
    let data: any;
    try { data = JSON.parse(rawText); } catch { data = { message: rawText }; }

    console.log(`Resposta (${response.status}):`, JSON.stringify(data));

    if (!response.ok) {
      throw new Error(data?.message || data?.error || `HTTP ${response.status}`);
    }

    // --- INBOX: Save outgoing button message ---
    try {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      let resolvedInstanciaId = instancia_id;

      if (!resolvedInstanciaId && serverUrl && instanceToken) {
        const { data: inst } = await supabase
          .from('user_whatsapp_instances')
          .select('id')
          .eq('server_url', serverUrl)
          .eq('instance_token', instanceToken)
          .limit(1)
          .maybeSingle();
        if (inst) resolvedInstanciaId = inst.id;
      }

      if (resolvedInstanciaId) {
        const agora = new Date().toISOString();
        const suffix = telefoneCompleto.slice(-8);
        const { data: existingContacts } = await supabase
          .from('whatsapp_contatos')
          .select('id, telefone')
          .eq('instancia_id', resolvedInstanciaId)
          .like('telefone', `%${suffix}`)
          .order('ultima_mensagem_em', { ascending: false, nullsFirst: false })
          .limit(1);
        const existingContact = existingContacts && existingContacts.length > 0 ? existingContacts[0] : null;

        const telefoneParaSalvar = existingContact?.telefone || telefoneCompleto;
        const buttonLabels = choices.map((c: string) => c.split('|')[0]).join(', ');
        const resumo = `📋 ${texto.substring(0, 80)}... [Botões: ${buttonLabels}]`;

        const rawWaId = data?.key?.id || data?.id || data?.messageId || data?.message?.id || null;
        const whatsappMsgId = rawWaId
          ? (String(rawWaId).includes(':') ? String(rawWaId).split(':').pop() || null : String(rawWaId))
          : null;

        const btnPayload = {
          instancia_id: resolvedInstanciaId,
          telefone_remoto: telefoneParaSalvar,
          conteudo: resumo,
          direcao: 'saida' as const,
          timestamp_msg: agora,
          lida: true,
          tipo_conteudo: 'texto',
          whatsapp_msg_id: whatsappMsgId,
        };

        if (whatsappMsgId) {
          await supabase.from('whatsapp_mensagens').upsert(btnPayload, {
            onConflict: 'instancia_id,whatsapp_msg_id',
            ignoreDuplicates: true,
          });
        } else {
          await supabase.from('whatsapp_mensagens').insert(btnPayload);
        }

        if (existingContact) {
          await supabase.from('whatsapp_contatos').update({
            ultima_mensagem: resumo.substring(0, 200),
            ultima_mensagem_em: agora,
          }).eq('id', existingContact.id);
        } else {
          await supabase.from('whatsapp_contatos').insert({
            instancia_id: resolvedInstanciaId,
            telefone: telefoneCompleto,
            ultima_mensagem: resumo.substring(0, 200),
            ultima_mensagem_em: agora,
            nao_lido: 0,
          });
        }

        console.log(`[INBOX] Botões de saída salvos para ${mask(telefoneCompleto)}`);
      }
    } catch (inboxErr) {
      console.error('[INBOX] Erro ao salvar botões no inbox:', inboxErr);
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Erro send-whatsapp-buttons:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
