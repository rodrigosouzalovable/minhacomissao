import { Ligar3c, ConfigurarTelefonia3c } from '@/components/telefonia/Telefonia3c';
import { ehEtiquetaAtendente } from '@/lib/etiquetaAtendente';
import { useClienteUsaLang } from '@/hooks/useClienteUsaLang';
import { cachedFetch } from "@/lib/rpcCache";
import { RefreshCw, Languages } from 'lucide-react';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Search, Send, Loader2, ShieldCheck, AlertCircle, Clock, Tag, X, Pin,
  Trash2, Paperclip, Reply, CheckSquare, Square, ChevronDown,
  Mic, AudioLines, FileText, Zap, Sun, Moon, Plus, Pencil, Users, Settings2,
  Bot, Download, ChevronUp, ArrowLeft, Smartphone, Phone, PhoneOff, Bookmark, Calculator, Handshake, Eye, EyeOff,
} from 'lucide-react';

const CORES_ETIQUETA = ['#25D366', '#FF6B6B', '#4ECDC4', '#FFD93D', '#6C5CE7', '#FF8A5C', '#EA4C89', '#00B4D8'];
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChatMessage } from '@/components/inbox/ChatMessage';
import { partesMensagemPagamento, enviarPartesSequenciais } from '@/lib/mensagemBoletoPix';
import { MetaConversaContextMenu } from '@/components/inbox/meta/MetaConversaContextMenu';
import { MetaEtiquetasDialog, MetaEtiqueta } from '@/components/inbox/meta/MetaEtiquetasDialog';
import { MetaMensagensRapidasDialog, MetaMsgRapida } from '@/components/inbox/meta/MetaMensagensRapidasDialog';
import { MetaNovaConversaDialog } from '@/components/inbox/meta/MetaNovaConversaDialog';
import { ReabrirComTemplateDialog } from '@/components/inbox/meta/ReabrirComTemplateDialog';
import { NotificacoesCpfBell } from '@/components/inbox/meta/NotificacoesCpfBell';
import { NaoClienteBell } from '@/components/inbox/meta/AtendimentosBell';
import { ConfirmarEnvioArquivoDialog } from '@/components/inbox/meta/ConfirmarEnvioArquivoDialog';
import { MetaFoldersDialog, type MetaInboxFolder } from '@/components/inbox/meta/MetaFoldersDialog';
import { MetaFolderAcessoDialog } from '@/components/inbox/meta/MetaFolderAcessoDialog';
import MetaIAConfigDialog from '@/components/inbox/meta/MetaIAConfigDialog';
import { MetaQualificacaoDialog, type MetaQualificacao } from '@/components/inbox/meta/MetaQualificacaoDialog';
import { MetaFolderConfigDialog, CAIXA_PADRAO_ID } from '@/components/inbox/meta/MetaFolderConfigDialog';
import { MetaNumerosConectadosDialog } from '@/components/inbox/meta/MetaNumerosConectadosDialog';
import { CopyButton } from '@/components/CopyButton';
import { CREDOR_MARCAS_LISTA, getCredorMarca } from "@/lib/credorMarcas";
import { ModeloMensagemDialog } from '@/components/modelo-mensagem/ModeloMensagemDialog';
import { ConsultaUmeDialog } from '@/components/inbox/meta/ConsultaUmeDialog';
import { AcordoUmeApiDialog, type AcordoEfetivado } from '@/components/inbox/meta/AcordoUmeApiDialog';
import { LancarAcordoDialog } from '@/components/inbox/meta/LancarAcordoDialog';
import { ultimaPropostaPortal } from '@/lib/umePropostaPortal';
import { AgendarRetornoDialog } from '@/components/inbox/meta/AgendarRetornoDialog';
import { useMetaCall } from '@/contexts/MetaCallContext';



import { useUserRole } from '@/hooks/useUserRole';
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger, ContextMenuSeparator,
} from '@/components/ui/context-menu';


import { MetaComposer, type MetaComposerHandle } from '@/components/inbox/meta/MetaComposer';
import { useMetaAudioRecorder } from '@/hooks/useMetaAudioRecorder';
import { MetaInstanceHealthBanner } from '@/components/inbox/meta/MetaInstanceHealthBanner';
import { MetaPoolReactivation } from '@/components/inbox/meta/MetaPoolReactivation';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { MetaConversationCost } from '@/components/inbox/meta/MetaConversationCost';
import { PromptSiteLovableButton } from '@/components/inbox/meta/PromptSiteLovableDialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { humanizarErroEnvio } from '@/lib/humanizarErroEnvio';
import { invokeErrorMessage } from '@/lib/invokeErrorMessage';
import { uploadInboxMedia } from '@/lib/inboxMediaUrl';
import { inboxPhoneSearch, inboxPhoneSearchArgs } from '@/lib/metaInboxPhoneSearch';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';

interface MetaInstance {
  id: string; nome: string | null; display_phone: string | null; ativo: boolean;
  saude_status?: string | null;
  saude_quality?: string | null;
  saude_name_status?: string | null;
  saude_ban_info?: any;
  saude_checked_at?: string | null;
  provider?: string | null;
  estado_pool?: string | null;
  pausa_automatica_ate?: string | null;
  pausa_automatica_motivo?: string | null;
}

interface MetaContato {
  id: string; instancia_id: string; telefone: string; nome: string | null; nome_perfil?: string | null; cpf?: string | null;
  ultima_mensagem: string | null; ultima_mensagem_em: string | null;
  ultima_msg_entrada_em: string | null; nao_lido: number;
  sla_dispensado_em?: string | null;
  fixado: boolean; prioridade_pagamento_em?: string | null;
  // Meta 2026 — WhatsApp Username + BSUID
  bsuid?: string | null;
  whatsapp_username?: string | null;
  telefone_visivel?: boolean | null;
  folder_id?: string | null;
  credor?: string | null;
}
interface MetaMensagem {
  id: string; instancia_id: string; telefone: string; conteudo: string;
  direcao: string; timestamp_msg: string; tipo_conteudo?: string;
  media_url?: string | null; wa_message_id?: string | null; status_envio?: string | null;
  erro?: string | null;
  wa_message_id_reply?: string | null; conteudo_citado?: string | null;
  contatos_payload?: any[] | null;
  transcricao?: string | null;
  template_botoes?: any[] | null;
}

const PAGE_SIZE = 40;
const JANELA_24H_MS = 24 * 60 * 60 * 1000;
const ALERTA_1H_MS = 60 * 60 * 1000;
const OPT_OUT_RE = /(bloque\w*\s*(o\s*|a\s*|meu\s*|esse\s*|este\s*)?(contato|numero|n[uú]mero)|^\s*sair\s*[.!]?\s*$|sair\s*da\s*lista|descadastr|nao\s*quero\s*mais\s*receber)/i;
/** Caixa PADRÃO: cliente falou por último, janela fecha em até 1h, sem dispensa e sem bloqueio/SAIR. */
function janelaUrgente(c: { ultima_msg_entrada_em?: string | null; ultima_mensagem_em?: string | null; sla_dispensado_em?: string | null; ultima_mensagem?: string | null }, agora: number): boolean {
  if (!c.ultima_msg_entrada_em) return false;
  const tEntrada = new Date(c.ultima_msg_entrada_em).getTime();
  const restante = tEntrada + 24 * 60 * 60 * 1000 - agora;
  if (restante <= 0 || restante > ALERTA_1H_MS) return false;
  const tUltima = c.ultima_mensagem_em ? new Date(c.ultima_mensagem_em).getTime() : 0;
  if (tUltima > tEntrada + 2000) return false;
  if (c.sla_dispensado_em && new Date(c.sla_dispensado_em).getTime() >= tEntrada) return false;
  const txt = String(c.ultima_mensagem || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (OPT_OUT_RE.test(txt)) return false;
  return true;
}
const FOLDER_CERTIFICADO_ID = '9267b296-24e6-425d-9f0e-0e4114c782d9';
const DOCUMENT_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'];
const DOCUMENT_ACCEPT = DOCUMENT_EXTENSIONS.map((ext) => `.${ext}`).join(',');
const MAX_DOCUMENT_BYTES = 100 * 1024 * 1024;

function formatTelefone(t: string) {
  const d = t.replace(/\D/g, '');
  if (d.length >= 13) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9, 13)}`;
  if (d.length >= 12) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
  return t;
}
function telefoneSemDDI(t: string) {
  return t.replace(/\D/g, '').replace(/^55/, '');
}
/** 11 dígitos -> 000.000.000-00 | 14 dígitos -> 00.000.000/0000-00 */
function formatDoc(raw?: string | null) {
  const d = String(raw ?? '').replace(/\D/g, '');
  if (d.length === 11) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  if (d.length === 14) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  return d || '';
}

function formatMsgTime(ts: string) { try { return format(new Date(ts), 'HH:mm', { locale: ptBR }); } catch { return ''; } }
function formatContatoTime(ts: string | null) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    if (d.toDateString() === new Date().toDateString()) return format(d, 'HH:mm');
    return format(d, 'dd/MM', { locale: ptBR });
  } catch { return ''; }
}

export default function InboxMeta() {
  const { tr, lang: usaLang } = useClienteUsaLang();
  const isClienteUsa = usaLang !== null;
  const { user } = useAuth();
  const { isAdmin, loading: roleLoading, refetch: refetchRole } = useUserRole();
  const [caixasCarregando, setCaixasCarregando] = useState(false);
  const { parceiroMeta, equipeUme } = useUserPermissions();
  const equipeAmaral = equipeUme === 'amaral' || (parceiroMeta && user?.id === 'a3e72fe9-5522-42ce-a0ce-fc1113a45f20');
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [instancias, setInstancias] = useState<MetaInstance[]>([]);
  const [filtroInstancia, setFiltroInstancia] = useState<string>('todas');
  const [contatos, setContatos] = useState<MetaContato[]>([]);
  const [contatoAtivo, setContatoAtivo] = useState<MetaContato | null>(null);
  // Bloqueio de chamadas por sufixo (8 dígitos): lido uma vez ao abrir a conversa.
  const [chamadasBloqueadas, setChamadasBloqueadas] = useState(false);
  const sufixoChamada = String(contatoAtivo?.telefone ?? '').replace(/\D/g, '').slice(-8);
  useEffect(() => {
    setChamadasBloqueadas(false);
    if (sufixoChamada.length !== 8) return;
    let cancelado = false;
    supabase.from('meta_chamadas_bloqueadas').select('id').eq('sufixo', sufixoChamada).maybeSingle()
      .then(({ data }) => { if (!cancelado) setChamadasBloqueadas(!!data); });
    return () => { cancelado = true; };
  }, [sufixoChamada]);
  const alternarBloqueioChamadas = async () => {
    if (sufixoChamada.length !== 8) return;
    const bloquear = !chamadasBloqueadas;
    if (!window.confirm(bloquear
      ? 'Bloquear chamadas deste cliente? As ligações dele serão recusadas automaticamente.'
      : 'Desbloquear chamadas deste cliente?')) return;
    const { data: auth } = await supabase.auth.getUser();
    const { error } = bloquear
      ? await supabase.from('meta_chamadas_bloqueadas').insert({
        sufixo: sufixoChamada, telefone: contatoAtivo?.telefone ?? null, bloqueado_por: auth.user?.id,
      })
      : await supabase.from('meta_chamadas_bloqueadas').delete().eq('sufixo', sufixoChamada);
    if (error && !/duplicate/i.test(error.message)) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      return;
    }
    setChamadasBloqueadas(bloquear);
    toast({ title: bloquear ? 'Chamadas bloqueadas' : 'Chamadas desbloqueadas' });
  };
  // CPF do contato: prioriza o gravado na conversa (planilha do Envio Meta);
  // se não houver, tenta resolver pelo telefone (últimos 8 dígitos).
  const [cpfPorTelefone, setCpfPorTelefone] = useState<string | null>(null);
  const cpfContatoDigits = String(contatoAtivo?.cpf ?? '').replace(/\D/g, '');
  const cpfDoContato = (cpfContatoDigits.length === 11 || cpfContatoDigits.length === 14)
    ? cpfContatoDigits
    : cpfPorTelefone;
  useEffect(() => {
    let cancelado = false;
    setCpfPorTelefone(null);
    const tel = String(contatoAtivo?.telefone ?? '').replace(/\D/g, '');
    if (cpfContatoDigits.length === 11 || cpfContatoDigits.length === 14) return;
    if (tel.length < 8) return;
    const suf = tel.slice(-8);
    (async () => {
      // 1) CPF já gravado em outra conversa do mesmo telefone (outra instância/caixa)
      const { data: outros } = await supabase
        .from('meta_whatsapp_contatos')
        .select('cpf, atualizado_em')
        .like('telefone', `%${suf}`)
        .not('cpf', 'is', null)
        .order('atualizado_em', { ascending: false })
        .limit(1);
      if (cancelado) return;
      const dOutro = String((outros || [])[0]?.cpf ?? '').replace(/\D/g, '');
      if (dOutro.length === 11 || dOutro.length === 14) { setCpfPorTelefone(dOutro); return; }
      // 2) Base de telefones vinculados ao CPF
      const { data } = await supabase
        .from('devedor_telefones')
        .select('devedor_cpf, ativo')
        .ilike('numero', `%${suf}`)
        .limit(5);
      if (cancelado) return;
      const melhor = (data || []).find((r: any) => r.ativo) || (data || [])[0];
      const d = String((melhor as any)?.devedor_cpf ?? '').replace(/\D/g, '');
      if (d.length === 11 || d.length === 14) setCpfPorTelefone(d);
    })();

    return () => { cancelado = true; };
  }, [contatoAtivo?.id, contatoAtivo?.telefone, cpfContatoDigits]);
  const [mensagens, setMensagens] = useState<MetaMensagem[]>([]);
  const [busca, setBusca] = useState('');
  const [buscaDebounced, setBuscaDebounced] = useState('');
  const buscaTelefoneGlobal = inboxPhoneSearch(busca) !== null;
  const [buscandoTelefone, setBuscandoTelefone] = useState(false);
  const [erroBuscaTelefone, setErroBuscaTelefone] = useState(false);
  const [erroLista, setErroLista] = useState(false);
  const [listaRecarregando, setListaRecarregando] = useState(false);
  const fetchContatosRef = useRef<null | (() => Promise<void>)>(null);

  // texto local vive no Composer (evita re-render do inbox inteiro por tecla)
  const [enviando, setEnviando] = useState(false);
  const envioTextoEmCurso = useRef(false);
  const [pendenciasPagamento, setPendenciasPagamento] = useState<Record<string, { raw: string; partes: string[]; replyTo?: string; replySnap?: string }>>({});
  const [enviandoArquivo, setEnviandoArquivo] = useState(false);
  const [carregandoMsgs, setCarregandoMsgs] = useState(false);
  const [erroMensagens, setErroMensagens] = useState(false);
  const mensagensRetryLoadMoreRef = useRef(false);
  const [paginaAtual, setPaginaAtual] = useState(0);
  const [temMaisAnteriores, setTemMaisAnteriores] = useState(true);
  const [carregandoAnteriores, setCarregandoAnteriores] = useState(false);
  const [filtroLeitura, setFiltroLeitura] = useState<'todas' | 'nao_lidas' | 'campanha'>('todas');

  const [etiquetas, setEtiquetas] = useState<MetaEtiqueta[]>([]);
  const [contatoEtiquetas, setContatoEtiquetas] = useState<Record<string, string[]>>({});
  const [contatosNaoCliente, setContatosNaoCliente] = useState<Set<string>>(new Set());
  const [filtroEtiqueta, setFiltroEtiqueta] = useState<Set<string>>(new Set());
  const [filtroEtOpen, setFiltroEtOpen] = useState(false);
  const [filtroJanela24h, setFiltroJanela24h] = useState(false);
  // Caixas de mensagens (folders) — null representa a caixa padrão (folder_id IS NULL)
  const [folders, setFolders] = useState<MetaInboxFolder[]>([]);
  const [traducaoVisivel, setTraducaoVisivel] = useState(false);
  const [traduzindoConversa, setTraduzindoConversa] = useState(false);
  const [traducoesMsg, setTraducoesMsg] = useState<Record<string, string>>({});
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [foldersDialogOpen, setFoldersDialogOpen] = useState(false);
  const [acessoFolder, setAcessoFolder] = useState<{ id: string | null; nome: string } | null>(null);
  const [iaConfigOpen, setIaConfigOpen] = useState(false);
  const [configFolder, setConfigFolder] = useState<{ id: string | null; nome: string } | null>(null);
  const [numerosFolder, setNumerosFolder] = useState<{ id: string | null; nome: string } | null>(null);
  // Qualificação de conversas
  const [qualificacoes, setQualificacoes] = useState<MetaQualificacao[]>([]);
  const [qualifPorContato, setQualifPorContato] = useState<Record<string, string[]>>({});
  const [qualifCaixas, setQualifCaixas] = useState<Record<string, boolean>>({});
  const [alertaEsperaCaixas, setAlertaEsperaCaixas] = useState<Record<string, boolean>>({});
  const [qualifDialogOpen, setQualifDialogOpen] = useState(false);
  const [qualifGerenciar, setQualifGerenciar] = useState(false);
  const [qualifContatoAlvo, setQualifContatoAlvo] = useState<MetaContato | null>(null);
  const [filtroQualifs, setFiltroQualifs] = useState<Set<string>>(new Set());
  const [filtroQualifOpen, setFiltroQualifOpen] = useState(false);
  const [modeloMsgOpen, setModeloMsgOpen] = useState(false);
  const [consultaUmeOpen, setConsultaUmeOpen] = useState(false);
  const [gerarAcordoUmeOpen, setGerarAcordoUmeOpen] = useState(false);
  const [lancarAcordoOpen, setLancarAcordoOpen] = useState(false);
  const [efetivadosPorConversa, setEfetivadosPorConversa] = useState<Record<string, AcordoEfetivado>>({});
  const [agendarRetornoOpen, setAgendarRetornoOpen] = useState(false);
  const { ligarOuPedirPermissao, permissaoDe, estado: estadoChamada, chamadasHabilitadas } = useMetaCall();


  // Meus Clientes (conversas com a etiqueta do próprio usuário)
  const [modoMeusClientes, setModoMeusClientes] = useState(false);
  // Separação de envios de campanha: somente admin, somente caixa PADRÃO.
  const separarCampanhas = isAdmin && currentFolderId === null && !modoMeusClientes;
  useEffect(() => { if (!separarCampanhas && filtroLeitura === 'campanha') setFiltroLeitura('todas'); }, [separarCampanhas, filtroLeitura]);
  const [mcDataIni, setMcDataIni] = useState<Date | undefined>(undefined);
  const [mcDataFim, setMcDataFim] = useState<Date | undefined>(undefined);
  const [mcMarcadores, setMcMarcadores] = useState<Set<string>>(new Set());
  const [minhaEtiquetaId, setMinhaEtiquetaId] = useState<string | null>(null);
  const [mcMarcadoresOpen, setMcMarcadoresOpen] = useState(false);
  const [mcExportando, setMcExportando] = useState(false);
  // Minimizar/maximizar os filtros da lista
  const [filtrosRecolhidos, setFiltrosRecolhidos] = useState<boolean>(() => {
    try { return localStorage.getItem('inbox-meta-filtros-recolhidos') === '1'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('inbox-meta-filtros-recolhidos', filtrosRecolhidos ? '1' : '0'); } catch { /* noop */ }
  }, [filtrosRecolhidos]);



  const [podeVerPadrao, setPodeVerPadrao] = useState(true);
  const [padraoVerificado, setPadraoVerificado] = useState(false);
  // Admin da própria caixa (pode gerenciar atendentes daquela caixa)
  const [adminPadrao, setAdminPadrao] = useState(false);
  const [adminCaixas, setAdminCaixas] = useState<Set<string>>(new Set());

  // Marca quando o usuário escolhe manualmente uma caixa (evita voltar para Padrão depois)
  const escolhaManualFolderRef = useRef(false);
  const [nomesCRM, setNomesCRM] = useState<Record<string, string>>({}); // suffix8 -> nome do devedor
  const [aberturasCnpj, setAberturasCnpj] = useState<Record<string, string>>({}); // suffix8 -> data de abertura

  const nomeExibido = (contato?: MetaContato | null) => {
    if (!contato) return '';
    const perfil = String(contato.nome_perfil || '').trim();
    if (perfil) return perfil;
    const crm = contato.telefone ? String(nomesCRM[suffix8(contato.telefone)] || '').trim() : '';
    if (crm) return crm;
    const legado = String(contato.nome || '').trim();
    if (/^(?:interactive|interativo|tudo\s+b[eé]m\??)$/iu.test(legado)) return '';
    return legado;
  };

  
  const [etiquetasOpen, setEtiquetasOpen] = useState(false);
  const [etiquetasConfigOpen, setEtiquetasConfigOpen] = useState(false);
  const [editEtId, setEditEtId] = useState<string | null>(null);
  const [editEtCor, setEditEtCor] = useState<string>(CORES_ETIQUETA[0]);
  const [msgRapidasOpen, setMsgRapidasOpen] = useState(false);
  const [novaConversaOpen, setNovaConversaOpen] = useState(false);
  const [reabrirTemplateOpen, setReabrirTemplateOpen] = useState(false);
  const [msgRapidas, setMsgRapidas] = useState<MetaMsgRapida[]>([]);

  const [selMultipla, setSelMultipla] = useState(false);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [respondendo, setRespondendo] = useState<MetaMensagem | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [arquivoParaConfirmar, setArquivoParaConfirmar] = useState<File | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<MetaComposerHandle>(null);
  const ehCaixaUsa = useMemo(() => {
    const fid = contatoAtivo?.folder_id;
    if (!fid) return false;
    const nome = (folders.find((f) => f.id === fid)?.nome || '').toUpperCase();
    return nome.includes('USA B2B');
  }, [contatoAtivo?.folder_id, folders]);
  useEffect(() => { setTraducaoVisivel(false); setTraducoesMsg({}); }, [contatoAtivo?.id]);
  const alternarTraducao = async () => {
    if (traducaoVisivel) { setTraducaoVisivel(false); return; }
    const pendentes = mensagens
      .filter((m) => !traducoesMsg[m.id] && String(m.conteudo || '').trim())
      .slice(-60);
    if (pendentes.length === 0) { setTraducaoVisivel(true); return; }
    setTraduzindoConversa(true);
    try {
      const { data, error } = await supabase.functions.invoke('traduzir-texto', {
        body: { modo: 'para_pt', textos: pendentes.map((m) => String(m.conteudo).slice(0, 4000)) },
      });
      const out = (data as any)?.traducoes;
      if (error || !Array.isArray(out)) throw new Error((data as any)?.error || 'Falha na tradução');
      setTraducoesMsg((prev) => {
        const n = { ...prev };
        pendentes.forEach((m, i) => { n[m.id] = out[i]; });
        return n;
      });
      setTraducaoVisivel(true);
    } catch (e: any) {
      toast({ title: 'Tradução', description: e?.message || 'Não foi possível traduzir a conversa.', variant: 'destructive' });
    } finally { setTraduzindoConversa(false); }
  };
  const [modoGravacao, setModoGravacao] = useState<'audio' | 'transcrito'>('audio');
  const [atendenteNome, setAtendenteNome] = useState<string>('');
  const [pendingTranscricao, setPendingTranscricao] = useState<string>('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from('profiles').select('nome').eq('id', user.id).maybeSingle();
      const nome = (data?.nome || '').trim();
      if (!nome) return;
      const APELIDOS: { match: RegExp; nome: string }[] = [
        { match: /^anna\s*fl[aá]via/i, nome: 'Anna Flavia' },
        { match: /^fernanda/i, nome: 'Fernanda' },
        { match: /^wallace/i, nome: 'Wallace' },
        { match: /^yasmi?n/i, nome: 'Yasmim' },
      ];
      const match = APELIDOS.find(a => a.match.test(nome));
      setAtendenteNome(match ? match.nome : nome.split(' ')[0]);
    })();
  }, [user]);


  const formatarMensagemAtendente = useCallback((t: string): string => {
    if (!atendenteNome) return t;
    if (/^\*Atendente\s/i.test(t)) return t;
    return `*Atendente ${atendenteNome}:*\n\n${t}`;
  }, [atendenteNome]);
  const themeStorageKey = user ? `inbox-meta-theme:${user.id}` : 'inbox-meta-theme';
  const [tema, setTema] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const k = user ? `inbox-meta-theme:${user.id}` : 'inbox-meta-theme';
      return (localStorage.getItem(k) as 'light' | 'dark') || 'light';
    } catch { return 'light'; }
  });
  useEffect(() => {
    if (!user) return;
    try {
      const saved = localStorage.getItem(themeStorageKey) as 'light' | 'dark' | null;
      if (saved) setTema(saved);
    } catch {}
  }, [user, themeStorageKey]);
  const toggleTema = () => {
    setTema(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(themeStorageKey, next); } catch {}
      return next;
    });
  };

  // ============== Carregamento ==============
  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await cachedFetch(`meta-envio-instancias:${user?.id}`, 120_000, async () => { const r = await (supabase as any).rpc('get_meta_whatsapp_active_instances_for_sending'); if (r.error) throw r.error; return r; }).catch((e: any) => ({ data: null, error: e }));
      setInstancias(((data as MetaInstance[]) ?? []).filter((i: any) => !isClienteUsa || !i.user_id || i.user_id === user.id));
    })();
  }, [user, isClienteUsa]);

  const fetchEtiquetas = useCallback(async () => {
    if (!user) return;
    const { data } = isClienteUsa
      ? await supabase.from('meta_whatsapp_etiquetas').select('id, nome, cor, ativa').eq('user_id', user.id).order('nome')
      : currentFolderId && !buscaTelefoneGlobal
      ? await (supabase as any).rpc('meta_etiquetas_da_caixa', { _folder: currentFolderId })
      : await supabase.from('meta_whatsapp_etiquetas').select('id, nome, cor, ativa').order('nome');
    setEtiquetas(((data as any[]) ?? []).filter((e) => !isClienteUsa || !ehEtiquetaAtendente(e.nome)).map((e) => ({ ...e, ativa: e.ativa !== false })) as MetaEtiqueta[]);
  }, [user, currentFolderId, buscaTelefoneGlobal, isClienteUsa]);

  const [etiquetasBloqueadas, setEtiquetasBloqueadas] = useState<Record<string, Set<string>>>({});
  const fetchContatosNaoCliente = useCallback(async (contatoIds?: string[]) => {
    const ids = (contatoIds ?? []).filter(Boolean);
    if (ids.length === 0) {
      setContatosNaoCliente(new Set());
      return;
    }
    const { data, error } = await (supabase as any).rpc('meta_inbox_nao_cliente_contatos', { _contato_ids: ids });
    if (error) return;
    setContatosNaoCliente(new Set(((data as Array<{ contato_id: string }>) ?? []).map((row) => row.contato_id)));
  }, []);
  // Janela mínima de reconsulta: eventos em rajada (Realtime/foco) não refazem
  // a leitura completa de etiquetas/qualificações quando a lista não mudou.
  const etiqCacheRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const qualifCacheRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const JANELA_RECONSULTA = 30_000;
  // Busca vínculos de etiqueta SOMENTE dos contatos exibidos na tela.
  // Antes fazia varredura completa da tabela em cada carregamento/foco.
  const etiqVistosRef = useRef<Map<string, number>>(new Map());
  const fetchContatoEtiquetas = useCallback(async (contatoIds?: string[], forcar = false) => {
    const todos = (contatoIds ?? []).filter(Boolean);
    if (todos.length === 0) return;
    const agora = Date.now();
    // Só busca contatos ainda não consultados dentro da janela (evita refazer a lista inteira).
    const vistos = etiqVistosRef.current;
    const ids = forcar ? todos : todos.filter((id) => agora - (vistos.get(id) ?? 0) >= JANELA_RECONSULTA);
    if (ids.length === 0) return;
    ids.forEach((id) => vistos.set(id, agora));
    etiqCacheRef.current = { key: ids.join(','), ts: agora };

    const CHUNK = 200;
    const all: Array<{ contato_id: string; etiqueta_id: string; origem: string | null }> = [];
    for (let i = 0; i < ids.length; i += CHUNK) {
      const slice = ids.slice(i, i + CHUNK);
      const { data, error } = await supabase
        .from('meta_whatsapp_contato_etiquetas')
        .select('contato_id, etiqueta_id, origem')
        .in('contato_id', slice);
      if (error) { etiqCacheRef.current = { key: '', ts: 0 }; ids.forEach((id) => vistos.delete(id)); return; } // preserva state anterior em caso de erro
      all.push(...((data as any[]) ?? []));
    }
    const map: Record<string, string[]> = {};
    for (const id of ids) map[id] = [];
    const bloq: Record<string, Set<string>> = {};
    all.forEach((r) => {
      if (!map[r.contato_id]) map[r.contato_id] = [];
      map[r.contato_id].push(r.etiqueta_id);
      if (r.origem === 'auto_atendente') {
        if (!bloq[r.contato_id]) bloq[r.contato_id] = new Set();
        bloq[r.contato_id].add(r.etiqueta_id);
      }
    });
    setContatoEtiquetas(prev => ({ ...prev, ...map }));
    setEtiquetasBloqueadas(prev => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return { ...next, ...bloq };
    });
  }, []);


  // Aplica evento realtime incrementalmente para não zerar o state a cada mudança
  const applyEtiquetaEvent = useCallback((payload: any) => {
    const evt = payload?.eventType;
    const row = payload?.new ?? payload?.old;
    if (!row?.contato_id || !row?.etiqueta_id) return;
    const cid: string = row.contato_id;
    const eid: string = row.etiqueta_id;
    const origem: string | null = payload?.new?.origem ?? null;

    if (evt === 'INSERT') {
      setContatoEtiquetas(prev => {
        const arr = prev[cid] ? [...prev[cid]] : [];
        if (!arr.includes(eid)) arr.push(eid);
        return { ...prev, [cid]: arr };
      });
      if (origem === 'auto_atendente') {
        setEtiquetasBloqueadas(prev => {
          const s = new Set(prev[cid] ?? []);
          s.add(eid);
          return { ...prev, [cid]: s };
        });
      }
    } else if (evt === 'DELETE') {
      setContatoEtiquetas(prev => {
        if (!prev[cid]) return prev;
        return { ...prev, [cid]: prev[cid].filter(x => x !== eid) };
      });
      setEtiquetasBloqueadas(prev => {
        if (!prev[cid]) return prev;
        const s = new Set(prev[cid]);
        s.delete(eid);
        return { ...prev, [cid]: s };
      });
    } else if (evt === 'UPDATE') {
      setEtiquetasBloqueadas(prev => {
        const s = new Set(prev[cid] ?? []);
        if (origem === 'auto_atendente') s.add(eid);
        else s.delete(eid);
        return { ...prev, [cid]: s };
      });
    }
  }, []);

  const fetchMsgRapidas = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from('meta_whatsapp_mensagens_rapidas')
      .select('id, titulo, tipo, conteudo, audio_url').eq('user_id', user.id).order('ordem');
    setMsgRapidas((data as MetaMsgRapida[]) ?? []);
  }, [user]);

  useEffect(() => { fetchEtiquetas(); fetchMsgRapidas(); }, [fetchEtiquetas, fetchMsgRapidas]);

  const fetchFolders = useCallback(async (tentativa = 0): Promise<void> => {
    if (!user || roleLoading) return;
    setCaixasCarregando(true);
    try {
      // Permissão da PADRÃO e lista de caixas ao mesmo tempo; PADRÃO decidida primeiro.
      const [foldersRes, dmRes, admRes] = await Promise.all([
        supabase.from('meta_inbox_folders').select('id, nome, cor, owner_id').order('nome'),
        isAdmin
          ? Promise.resolve({ data: null, error: null })
          : (supabase as any).from('meta_inbox_default_members').select('user_id, admin').eq('user_id', user.id).maybeSingle(),
        (supabase as any).from('meta_inbox_folder_members').select('folder_id').eq('user_id', user.id).eq('admin', true),
      ]);
      if (dmRes.error || foldersRes.error) {
        // Falha temporária: não concluir "sem acesso"; tenta mais uma vez.
        if (tentativa < 1) { setTimeout(() => { void fetchFolders(tentativa + 1); }, 2000); }
        return;
      }
      if (isAdmin) { setPodeVerPadrao(true); setAdminPadrao(false); }
      else { setPodeVerPadrao(!!dmRes.data); setAdminPadrao(!!(dmRes.data as any)?.admin); }
      setFolders(((foldersRes.data as any) ?? []) as MetaInboxFolder[]);
      if (!admRes.error) setAdminCaixas(new Set(((admRes.data as any[]) ?? []).map((r) => r.folder_id as string)));
      setPadraoVerificado(true);
    } finally {
      setCaixasCarregando(false);
    }
  }, [user, isAdmin, roleLoading]);

  const atualizarCaixas = useCallback(async () => {
    setListaRecarregando(true);
    try {
      await refetchRole();
      await fetchFolders();
      // Atualiza a caixa aberta sem voltar à PADRÃO ou perder a escolha manual.
      await fetchContatosRef.current?.();
    } finally {
      setListaRecarregando(false);
    }
  }, [fetchFolders, refetchRole]);

  // Deep links select only folders already returned by the viewer's RLS.
  useEffect(() => {
    if (!user || !padraoVerificado || caixasCarregando) return;
    const params = new URLSearchParams(location.search);
    const caixa = params.get('caixa');
    if (!caixa) return;
    if (folders.some(folder => folder.id === caixa)) {
      escolhaManualFolderRef.current = true;
      setCurrentFolderId(caixa);
      setModoMeusClientes(false);
      setContatoAtivo(null);
      setBusca('');
      setBuscaDebounced('');
      setFiltroInstancia('todas');
      setFiltroEtiqueta(new Set());
      setFiltroLeitura('todas');
    } else {
      toast({ title: 'Caixa indisponível', description: 'Você não tem acesso a esta caixa.' });
    }
    params.delete('caixa');
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : '' }, { replace: true });
  }, [user, padraoVerificado, caixasCarregando, folders, location.pathname, location.search, navigate, toast]);

  const handleApagarCaixa = useCallback(async (folder: MetaInboxFolder) => {
    if (!window.confirm(`Tem certeza que deseja apagar a caixa "${folder.nome}"?\n\nAs conversas não serão excluídas, apenas voltarão para a caixa padrão.`)) return;
    const { data: apagadas, error } = await supabase
      .from('meta_inbox_folders').delete().eq('id', folder.id).select('id');
    if (error) {
      toast({ title: 'Erro ao apagar caixa', description: error.message, variant: 'destructive' });
      return;
    }
    if (!apagadas || apagadas.length === 0) {
      // RLS não permitiu o DELETE: o Supabase devolve zero linhas sem erro.
      toast({
        title: 'Caixa não foi apagada',
        description: 'Você não tem permissão para excluir esta caixa. Peça a um administrador do sistema.',
        variant: 'destructive',
      });
      fetchFolders();
      return;
    }
    toast({ title: 'Caixa apagada', description: `A caixa "${folder.nome}" foi removida.` });
    if (currentFolderId === folder.id) {
      setCurrentFolderId(null);
    }
    fetchFolders();
  }, [currentFolderId, fetchFolders, toast]);


  useEffect(() => { fetchFolders(); }, [fetchFolders]);

  const fetchQualificacoes = useCallback(async () => {
    const { data } = await (supabase as any).from('meta_qualificacoes')
      .select('id, nome, cor, ordem, ativo, parent_id').order('ordem');
    setQualificacoes(((data as any) ?? []) as MetaQualificacao[]);
    const { data: cx } = await (supabase as any).from('meta_qualificacao_caixa')
      .select('folder_id, ativo, alerta_espera_ativo');
    const map: Record<string, boolean> = {};
    const mapAlerta: Record<string, boolean> = {};
    ((cx as any[]) ?? []).forEach(r => {
      map[r.folder_id] = !!r.ativo;
      mapAlerta[r.folder_id] = r.alerta_espera_ativo !== false;
    });
    setQualifCaixas(map);
    setAlertaEsperaCaixas(mapAlerta);
  }, []);

  useEffect(() => { fetchQualificacoes(); }, [fetchQualificacoes]);

  const qualifVistosRef = useRef<Map<string, number>>(new Map());
  const fetchQualifContatos = useCallback(async (todos: string[], forcar = false) => {
    if (!todos.length) { setQualifPorContato({}); qualifCacheRef.current = { key: '', ts: 0 }; qualifVistosRef.current.clear(); return; }
    const agora = Date.now();
    // Só consulta contatos ainda não carregados dentro da janela.
    const vistos = qualifVistosRef.current;
    const ids = forcar ? todos : todos.filter((id) => agora - (vistos.get(id) ?? 0) >= JANELA_RECONSULTA);
    if (!ids.length) return;
    ids.forEach((id) => vistos.set(id, agora));
    qualifCacheRef.current = { key: ids.join(','), ts: agora };
    const map: Record<string, string[]> = {};
    for (const id of ids) map[id] = [];

    for (let i = 0; i < ids.length; i += 300) {
      const slice = ids.slice(i, i + 300);
      const { data, error } = await (supabase as any).from('meta_contato_qualificacao')
        .select('contato_id, qualificacao_id').in('contato_id', slice);
      if (error) { slice.forEach((id) => { vistos.delete(id); delete map[id]; }); continue; }
      ((data as any[]) ?? []).forEach(r => {
        if (!map[r.contato_id]) map[r.contato_id] = [];
        if (r.qualificacao_id) map[r.contato_id].push(r.qualificacao_id);
      });
    }
    setQualifPorContato(prev => ({ ...prev, ...map }));
  }, []);

  const qualificacaoAtivaNaCaixa = qualifCaixas[currentFolderId ?? CAIXA_PADRAO_ID] ?? true;
  const acordoQualificacaoId = 'cc1df1df-38b3-4be8-a020-b74ba2271388';
  const marcarAcordoAmaral = useMutation({
    mutationFn: async ({ contatoId, marcado }: { contatoId: string; marcado: boolean }) => {
      const { error } = await supabase.rpc('amaral_marcar_acordo', { _contato: contatoId, _marcado: marcado });
      if (error) throw error;
    },
    onSuccess: (_, { contatoId, marcado }) => {
      setQualifPorContato(prev => ({ ...prev, [contatoId]: marcado
        ? Array.from(new Set([...(prev[contatoId] ?? []), acordoQualificacaoId]))
        : (prev[contatoId] ?? []).filter(id => id !== acordoQualificacaoId) }));
      qualifVistosRef.current.delete(contatoId);
      toast({ title: marcado ? 'Acordo marcado para o CPC-A da equipe Amaral' : 'Marcação de acordo removida' });
    },
    onError: (error: Error) => toast({ title: 'Não foi possível marcar o acordo', description: error.message, variant: 'destructive' }),
  });
  const alertaEsperaAtivoNaCaixa = alertaEsperaCaixas[currentFolderId ?? CAIXA_PADRAO_ID] ?? true;

  // Caixas ocultas: preferência visual e pessoal (localStorage por usuário).
  const ocultasKey = `inbox-meta-caixas-ocultas:${user?.id ?? 'anon'}`;
  const [caixasOcultas, setCaixasOcultas] = useState<string[]>([]);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(ocultasKey) || '[]'); setCaixasOcultas(Array.isArray(v) ? v : []); } catch { setCaixasOcultas([]); }
  }, [ocultasKey]);
  const salvarOcultas = (ids: string[]) => { setCaixasOcultas(ids); localStorage.setItem(ocultasKey, JSON.stringify(ids)); };
  const ocultarCaixa = (id: string) => {
    salvarOcultas(Array.from(new Set([...caixasOcultas, id])));
    if (currentFolderId === id) { escolhaManualFolderRef.current = true; setCurrentFolderId(null); }
  };
  const desocultarCaixa = (id: string) => salvarOcultas(caixasOcultas.filter((x) => x !== id));
  // Somente caixas permitidas (RLS já filtra a lista de folders)
  const foldersOcultos = folders.filter((f) => caixasOcultas.includes(f.id));
  const foldersVisiveis = folders.filter((f) => !caixasOcultas.includes(f.id) || f.id === currentFolderId);

  // Se a caixa ativa não é permitida, cai na primeira permitida.
  // Só age depois de confirmar a permissão da caixa Padrão (evita trocar de caixa durante o carregamento).
  useEffect(() => {
    if (!padraoVerificado) return;
    if (currentFolderId === null) {
      if (!podeVerPadrao && foldersVisiveis.length > 0) setCurrentFolderId(foldersVisiveis[0].id);
      return;
    }
    if (!foldersVisiveis.some((f) => f.id === currentFolderId)) {
      setCurrentFolderId(podeVerPadrao ? null : (foldersVisiveis[0]?.id ?? null));
      return;
    }
    // Voltou a ter acesso ao Padrão e o usuário ainda não escolheu caixa manualmente → volta ao Padrão
    if (podeVerPadrao && !escolhaManualFolderRef.current) setCurrentFolderId(null);
  }, [padraoVerificado, podeVerPadrao, foldersVisiveis, currentFolderId]);

  // Atendentes responsáveis pela caixa ativa: nomes permitidos para etiqueta
  const [nomesAtendenteCaixa, setNomesAtendenteCaixa] = useState<Set<string> | null>(null);
  useEffect(() => {
    let cancelado = false;
    (async () => {
      if (!user) return;
      const q = currentFolderId
        ? (supabase as any).from('meta_inbox_folder_members').select('user_id').eq('folder_id', currentFolderId)
        : (supabase as any).from('meta_inbox_default_members').select('user_id');
      const { data: mem } = await q;
      const ids = ((mem as any[]) ?? []).map((m) => m.user_id);
      if (cancelado) return;
      if (ids.length === 0) { setNomesAtendenteCaixa(null); return; }
      const { data: profs } = await supabase.from('profiles').select('id, nome').in('id', ids);
      if (cancelado) return;
      const nomes = new Set<string>(
        ((profs as any[]) ?? [])
          .map((p) => String(p.nome || '').trim().toLowerCase())
          .filter(Boolean)
      );
      setNomesAtendenteCaixa(nomes.size > 0 ? nomes : null);
    })();
    return () => { cancelado = true; };
  }, [user, currentFolderId]);

  // Etiquetas ativas (desativadas ficam invisíveis nos menus/filtros)
  const etiquetasAtivas = useMemo(() => etiquetas.filter(e => e.ativa !== false), [etiquetas]);

  // Etiquetas oferecidas no menu de contexto: atendentes só da caixa ativa
  // A etiqueta do próprio usuário sempre aparece, mesmo sem escala na caixa.
  const etiquetasMenu = useMemo(() => {
    const base = !nomesAtendenteCaixa ? etiquetasAtivas : etiquetasAtivas.filter((e) => {
      const nome = String(e.nome || '').trim();
      if (!/^atendente:/i.test(nome)) return true;
      if (e.id === minhaEtiquetaId) return true;
      const puro = nome.replace(/^atendente:\s*/i, '').trim().toLowerCase();
      return nomesAtendenteCaixa.has(puro);
    });
    if (minhaEtiquetaId && !base.some((e) => e.id === minhaEtiquetaId)) {
      const minha = etiquetas.find((e) => e.id === minhaEtiquetaId);
      if (minha) return [...base, minha].sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
    }
    return base;
  }, [etiquetasAtivas, nomesAtendenteCaixa, minhaEtiquetaId, etiquetas]);

  const podeAdministrarCaixaAtual = useMemo(() => {
    if (currentFolderId === null) return isAdmin || adminPadrao;
    const atual = folders.find((folder) => folder.id === currentFolderId);
    return isAdmin || atual?.owner_id === user?.id || adminCaixas.has(currentFolderId);
  }, [adminCaixas, adminPadrao, currentFolderId, folders, isAdmin, user?.id]);

  // Etiqueta "Atendente: <meu nome>" do usuário logado (para "Meus Clientes")
  useEffect(() => {
    if (!user || etiquetas.length === 0) return;
    let cancelado = false;
    (async () => {
      const { data } = await supabase.from('profiles').select('nome').eq('id', user.id).maybeSingle();
      if (cancelado) return;
      const meuNome = norm(String((data as any)?.nome || '').trim());
      if (!meuNome) { setMinhaEtiquetaId(null); return; }
      const apelido = norm(atendenteNome);
      const cand = etiquetas.find((e) => {
        const nome = String(e.nome || '').trim();
        if (!/^atendente:/i.test(nome)) return false;
        const puro = norm(nome.replace(/^atendente:\s*/i, '').trim());
        if (!puro) return false;
        return puro === meuNome || meuNome.startsWith(puro) || puro.startsWith(meuNome) ||
          (!!apelido && (puro === apelido || puro.startsWith(apelido)));
      });
      setMinhaEtiquetaId(cand?.id ?? null);
    })();
    return () => { cancelado = true; };
  }, [user, etiquetas, atendenteNome]);


  // Paginação da lista de conversas: lote inicial leve + "carregar mais"
  const PAGE_CONTATOS = 40;
  const contatoIdsRef = useRef<string[]>([]);
  const taggedPageRef = useRef<{ key: string; rows: MetaContato[]; exhausted: boolean }>({ key: '', rows: [], exhausted: false });
  const contatosRequestRef = useRef(0);
  const lastRefreshRef = useRef(0);
  const contatoLinkDiretoRef = useRef<MetaContato | null>(null);
  const [limiteContatos, setLimiteContatos] = useState(PAGE_CONTATOS);
  const [totalContatos, setTotalContatos] = useState<number | null>(null);

  const [carregandoMais, setCarregandoMais] = useState(false);

  // Troca de caixa/instância/aba/busca volta ao primeiro lote
  useEffect(() => { setLimiteContatos(PAGE_CONTATOS); }, [filtroInstancia, buscaDebounced, currentFolderId, modoMeusClientes, mcDataIni, mcDataFim, mcMarcadores, filtroEtiqueta, filtroLeitura]);

  // Link direto (aviso "Cliente autorizou a chamada"): abre a conversa do cliente
  const ultimoLinkDiretoRef = useRef('');
  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(location.search);
    const contatoId = params.get('contato') || '';
    const telefone = (params.get('telefone') || '').replace(/\D/g, '');
    const instanciaId = params.get('instancia') || '';
    if (!contatoId && !telefone) {
      ultimoLinkDiretoRef.current = '';
      return;
    }

    const assinatura = `${contatoId}:${telefone}:${instanciaId}`;
    if (ultimoLinkDiretoRef.current === assinatura) return;
    ultimoLinkDiretoRef.current = assinatura;

    let cancelado = false;
    void (async () => {
      const cols = 'id, instancia_id, telefone, nome, nome_perfil, cpf, ultima_mensagem, ultima_mensagem_em, ultima_msg_entrada_em, sla_dispensado_em, nao_lido, fixado, folder_id, credor, prioridade_pagamento_em';
      let q = supabase.from('meta_whatsapp_contatos').select(cols).limit(1);
      if (contatoId) {
        q = q.eq('id', contatoId);
      } else {
        q = q.like('telefone', `%${telefone.slice(-8)}`);
        if (instanciaId) q = q.eq('instancia_id', instanciaId);
      }
      const { data } = await q.maybeSingle();
      if (cancelado) return;
      if (data) {
        contatoLinkDiretoRef.current = data as MetaContato;
        setModoMeusClientes(false);
        setBusca('');
        setBuscaDebounced('');
        setFiltroInstancia('todas');
        setFiltroEtiqueta(new Set());
        setFiltroLeitura('todas');
        setFiltroJanela24h(false);
        setFiltroQualifs(new Set());
        setCurrentFolderId((data as any).folder_id ?? null);
        setContatoAtivo(data as any);
        setContatos(prev => prev.some(c => c.id === data.id) ? prev : [data as MetaContato, ...prev]);
      } else {
        toast({ title: 'Conversa indisponível', description: 'A conversa foi removida ou você não tem acesso a esta caixa.' });
      }

      const limpos = new URLSearchParams(location.search);
      ['contato', 'telefone', 'instancia'].forEach(k => limpos.delete(k));
      navigate({ pathname: location.pathname, search: limpos.toString() ? `?${limpos.toString()}` : '' }, { replace: true });
    })();

    return () => { cancelado = true; };
  }, [user, toast, location.pathname, location.search, navigate]);


  const fetchContatos = useCallback(async () => {
    if (!user) return;
    // Never query the owner's default box before this viewer's access resolves.
    if (!padraoVerificado || (currentFolderId === null && !podeVerPadrao)) return;
    const request = ++contatosRequestRef.current;
    const selectCols = 'id, instancia_id, telefone, nome, nome_perfil, cpf, ultima_mensagem, ultima_mensagem_em, ultima_msg_entrada_em, sla_dispensado_em, nao_lido, fixado, folder_id, credor, prioridade_pagamento_em';

    const phoneSuffix = inboxPhoneSearch(buscaDebounced);
    if (phoneSuffix) {
      setBuscandoTelefone(true);
      setErroBuscaTelefone(false);
      const { data, error } = await supabase.rpc('meta_inbox_phone_search', inboxPhoneSearchArgs(phoneSuffix, limiteContatos));
      if (request !== contatosRequestRef.current) return;
      setBuscandoTelefone(false);
      if (error) {
        setErroBuscaTelefone(true);
        console.error('Inbox phone search failed', { code: error.code });
        toast({ title: 'Não foi possível concluir a pesquisa', description: 'Tente novamente pelo botão abaixo da pesquisa.', variant: 'destructive' });
        return;
      }
      const lista = (data as MetaContato[]) ?? [];
      setErroLista(false);
      setContatos(lista);
      contatoIdsRef.current = lista.map(c => c.id);
      void Promise.all([fetchContatoEtiquetas(contatoIdsRef.current), fetchQualifContatos(contatoIdsRef.current), fetchContatosNaoCliente(contatoIdsRef.current)]);
      return;
    }
    setBuscandoTelefone(false);
    setErroBuscaTelefone(false);

    // Etiquetas e Meus Clientes: paginação diretamente no banco, sem varrer todos os vínculos.
    if (modoMeusClientes || filtroEtiqueta.size > 0) {
      const etiquetaIds = modoMeusClientes ? (minhaEtiquetaId ? [minhaEtiquetaId] : []) : Array.from(filtroEtiqueta);
      const iniIso = mcDataIni ? new Date(new Date(mcDataIni).setHours(0, 0, 0, 0)).toISOString() : null;
      const fimIso = mcDataFim ? new Date(new Date(mcDataFim).setHours(23, 59, 59, 999)).toISOString() : null;
      const buscaLocal = buscaDebounced.trim();
      const buscaDigitos = buscaLocal.replace(/\D/g, '');
      const buscaInstancia = buscaLocal && instancias.some(i =>
        norm(i.nome || '').includes(norm(buscaLocal)) ||
        (buscaDigitos.length >= 4 && String(i.display_phone || '').replace(/\D/g, '').includes(buscaDigitos)));
      const buscaNoServidor = buscaInstancia ? '' : buscaLocal;
      const key = JSON.stringify([modoMeusClientes, [...etiquetaIds].sort(), [...mcMarcadores].sort(), filtroInstancia, currentFolderId, iniIso, fimIso, buscaNoServidor, filtroLeitura]);
      const cached = taggedPageRef.current.key === key ? taggedPageRef.current : null;
      const rows = cached ? [...cached.rows] : [];
      let exhausted = cached?.exhausted ?? false;
      if (etiquetaIds.length === 0) {
        taggedPageRef.current = { key, rows: [], exhausted: true };
        setContatos([]);
        contatoIdsRef.current = [];
        return;
      }
      while (rows.length < limiteContatos && !exhausted) {
        const { data, error } = await supabase.rpc('meta_inbox_tagged_search_page', {
          p_etiquetas: etiquetaIds, p_qualificacoes: modoMeusClientes ? Array.from(mcMarcadores) : [],
          p_busca: buscaNoServidor,
          p_apenas_nao_lidas: filtroLeitura === 'nao_lidas',
          p_instancia: filtroInstancia === 'todas' ? null : filtroInstancia,
          p_folder: currentFolderId, p_filtrar_folder: !modoMeusClientes,
          p_arquivado: false, p_filtrar_arquivado: false,
          p_inicio: modoMeusClientes ? iniIso : null, p_fim: modoMeusClientes ? fimIso : null,
          p_limit: PAGE_CONTATOS, p_offset: rows.length,
        });
        if (request !== contatosRequestRef.current) return;
        if (error) { setErroLista(true); console.error('Falha ao carregar conversas por etiqueta:', error); return; }
        const page = (data as MetaContato[]) ?? [];
        rows.push(...page);
        if (page.length < PAGE_CONTATOS) exhausted = true;
      }
      if (request !== contatosRequestRef.current) return;
      taggedPageRef.current = { key, rows, exhausted };
      const lista = rows.slice(0, limiteContatos);
      setErroLista(false);
      setContatos(lista);
      contatoIdsRef.current = lista.map(c => c.id);
      void Promise.all([fetchContatoEtiquetas(contatoIdsRef.current), fetchQualifContatos(contatoIdsRef.current), fetchContatosNaoCliente(contatoIdsRef.current)]);
      return;
    }



    // Lista base paginada: todas as conversas ficam na caixa principal.
    // arquivado=false vale para todas as linhas, mas mantém os índices (que começam por essa coluna).
    let q = supabase.from('meta_whatsapp_contatos')
      .select(selectCols)
      .eq('arquivado', false)
      .order('ultima_mensagem_em', { ascending: false, nullsFirst: false })
      .limit(limiteContatos);

    if (filtroInstancia !== 'todas') q = q.eq('instancia_id', filtroInstancia);
    if (filtroLeitura === 'nao_lidas') q = q.gt('nao_lido', 0);
    // PADRÃO do admin: envios de campanha sem resposta ficam em aba própria.
    if (separarCampanhas) {
      if (filtroLeitura === 'campanha') q = q.is('ultima_msg_entrada_em', null).eq('fixado', false);
      else q = q.or('ultima_msg_entrada_em.not.is.null,fixado.eq.true');
    }
    if (currentFolderId === null) q = q.is('folder_id', null);
    else q = q.eq('folder_id', currentFolderId);
    // Total da visualização: contagem leve só no primeiro lote (sem polling).
    if (limiteContatos === PAGE_CONTATOS) {
      setTotalContatos(null);
      let qc = supabase.from('meta_whatsapp_contatos').select('id', { count: 'estimated', head: true }).eq('arquivado', false);
      if (filtroInstancia !== 'todas') qc = qc.eq('instancia_id', filtroInstancia);
      if (filtroLeitura === 'nao_lidas') qc = qc.gt('nao_lido', 0);
      if (separarCampanhas) {
        if (filtroLeitura === 'campanha') qc = qc.is('ultima_msg_entrada_em', null).eq('fixado', false);
        else qc = qc.or('ultima_msg_entrada_em.not.is.null,fixado.eq.true');
      }
      qc = currentFolderId === null ? qc.is('folder_id', null) : qc.eq('folder_id', currentFolderId);
      void qc.then(({ count }) => { if (request === contatosRequestRef.current) setTotalContatos(count ?? null); });
    }
    const { data: base, error: erroBase } = await q;
    if (request !== contatosRequestRef.current) return;
    setErroLista(!!erroBase);
    if (erroBase) {
      console.error('[inbox-meta] lista', erroBase.message);
      return; // Keep the last successful list during a temporary read failure.
    }
    let combinados: MetaContato[] = (base as MetaContato[]) ?? [];

    // Busca server-side: se usuário digitou algo, procura no banco inteiro
    // e mescla com a lista base para nunca "sumir" conversas antigas.
    const bRaw = buscaDebounced.trim();

    if (bRaw) {
      const bDigits = bRaw.replace(/\D/g, '');
      const orParts: string[] = [];
      // ilike com escape básico de vírgulas e parênteses
      const safeText = bRaw.replace(/[,()%]/g, ' ').trim();
      if (safeText) orParts.push(`nome.ilike.%${safeText}%`, `nome_perfil.ilike.%${safeText}%`);
      if (bDigits) {
        orParts.push(`telefone.ilike.%${bDigits}%`);
        // Também casa pelo sufixo (últimos 8 dígitos) — tolera o "9" extra do celular
        if (bDigits.length >= 8) orParts.push(`telefone.ilike.%${bDigits.slice(-8)}`);
      }
      if (orParts.length) {
        // Busca em toda a base autorizada: nenhuma conversa pode parecer perdida.
        let qs = supabase.from('meta_whatsapp_contatos')
          .select(selectCols)
          .or(orParts.join(','))
          .eq('arquivado', false)
          .order('ultima_mensagem_em', { ascending: false, nullsFirst: false })
          .limit(200);

        if (filtroInstancia !== 'todas') qs = qs.eq('instancia_id', filtroInstancia);
        if (filtroLeitura === 'nao_lidas') qs = qs.gt('nao_lido', 0);
        if (currentFolderId === null) qs = qs.is('folder_id', null);
        else qs = qs.eq('folder_id', currentFolderId);
        const { data: extras } = await qs;
        if (request !== contatosRequestRef.current) return;
        if (extras?.length) {
          const seen = new Set(combinados.map(c => c.id));
          for (const e of extras as MetaContato[]) {
            if (!seen.has(e.id)) { combinados.push(e); seen.add(e.id); }
          }
        }
      }
    }

    // Um link direto pode apontar para uma conversa antiga fora da primeira página.
    const vinculado = contatoLinkDiretoRef.current;
    if (vinculado && vinculado.folder_id === currentFolderId &&
        (filtroInstancia === 'todas' || filtroInstancia === vinculado.instancia_id) && !combinados.some(c => c.id === vinculado.id)) {
      combinados = [vinculado, ...combinados];
    }
    setContatos(combinados);
    contatoIdsRef.current = combinados.map(c => c.id);
    // Etiquetas apenas dos contatos que entraram na lista
    void Promise.all([fetchContatoEtiquetas(contatoIdsRef.current), fetchQualifContatos(contatoIdsRef.current), fetchContatosNaoCliente(contatoIdsRef.current)]);
  }, [user, padraoVerificado, podeVerPadrao, filtroInstancia, buscaDebounced, currentFolderId, limiteContatos, fetchContatoEtiquetas, fetchQualifContatos, fetchContatosNaoCliente, modoMeusClientes, minhaEtiquetaId, mcDataIni, mcDataFim, mcMarcadores, filtroEtiqueta, filtroLeitura, instancias, toast, separarCampanhas]);
  fetchContatosRef.current = fetchContatos;

  // Debounce da busca — evita bater no banco a cada tecla
  useEffect(() => {
    const t = setTimeout(() => setBuscaDebounced(busca), 250);
    return () => clearTimeout(t);
  }, [busca]);

  useEffect(() => {
    let ativo = true;
    (async () => {
      if (limiteContatos > PAGE_CONTATOS) setCarregandoMais(true);
      await fetchContatos();
      lastRefreshRef.current = Date.now();
      if (ativo) setCarregandoMais(false);
    })();
    return () => { ativo = false; };
  }, [fetchContatos]); // eslint-disable-line react-hooks/exhaustive-deps

  // Realtime (agrupado) — sem polling periódico
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const agendarRefetch = () => {
      if (timer) return; // agrupa rajadas de eventos em uma única leitura
      // Atualizações em lote não devem reler até 20 páginas de etiquetas a cada mensagem.
      // Ao voltar para a aba, visibilitychange reconcilia a lista imediatamente.
      timer = setTimeout(() => {
        timer = null;
        if (document.visibilityState === 'visible') {
          taggedPageRef.current = { key: '', rows: [], exhausted: false };
          void fetchContatos();
          lastRefreshRef.current = Date.now();
        }
      }, 15000);
    };
    const contatosFilter = currentFolderId ? { filter: `folder_id=eq.${currentFolderId}` } : {};
    const channel = supabase
      .channel('meta-inbox-contatos')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meta_whatsapp_contatos', ...contatosFilter }, (payload) => {
        const row = payload.new as { id?: string; qualificacao_auto_em?: string | null };
        const old = payload.old as { qualificacao_auto_em?: string | null };
        if (row.id && row.qualificacao_auto_em && row.qualificacao_auto_em !== old.qualificacao_auto_em) {
          qualifVistosRef.current.delete(row.id);
          // Reuse the existing channel; a small forced read updates the open thread.
          if (row.id === activeThreadIdRef.current) void fetchQualifContatos([row.id], true);
        }
        agendarRefetch();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meta_whatsapp_contato_etiquetas' }, (payload) => {
        taggedPageRef.current = { key: '', rows: [], exhausted: false };
        applyEtiquetaEvent(payload);
        agendarRefetch();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meta_whatsapp_etiquetas' }, () => {
        fetchEtiquetas();
      })
      .subscribe();
    const onVis = () => {
      if (!document.hidden && Date.now() - lastRefreshRef.current > 30_000) {
        taggedPageRef.current = { key: '', rows: [], exhausted: false };
        void fetchContatos();
        lastRefreshRef.current = Date.now();
        // fetchContatos reconcilia etiquetas e qualificações; não duplicar a leitura aqui.
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [user, currentFolderId, fetchContatos, fetchContatoEtiquetas, fetchEtiquetas, applyEtiquetaEvent, fetchQualifContatos]);


  // ============== Mensagens ==============
  // Cache em memória das mensagens por conversa (abertura instantânea ao reabrir)
  const msgCacheRef = useRef<Map<string, MetaMensagem[]>>(new Map());

  const activeThreadIdRef = useRef<string | null>(null);
  activeThreadIdRef.current = contatoAtivo?.id ?? null;
  const threadRequestRef = useRef(0);

  const fetchMensagens = useCallback(async (contato: MetaContato, loadMore = false) => {
    const request = ++threadRequestRef.current;
    const cached = msgCacheRef.current.get(contato.id);
    if (loadMore) setCarregandoAnteriores(true);
    else if (!cached?.length) setCarregandoMsgs(true);
    const offset = loadMore ? (paginaAtual + 1) * PAGE_SIZE : 0;
    // Casa pelo sufixo de 8 dígitos para unificar variações com/sem "9" do celular
    const telDigits = String(contato.telefone || '').replace(/\D/g, '');
    const telSuffix = telDigits.length >= 8 ? telDigits.slice(-8) : telDigits;
    const { data, error } = await supabase.rpc('meta_mensagens_thread', {
      _instancia: contato.instancia_id,
      _suffix: telSuffix,
      _limit: PAGE_SIZE,
      _offset: offset,
    });
    if (activeThreadIdRef.current !== contato.id || request !== threadRequestRef.current) return;
    if (error) {
      // A failed read is not an empty history and must not advance pagination.
      mensagensRetryLoadMoreRef.current = loadMore;
      setErroMensagens(true);
      setCarregandoMsgs(false);
      setCarregandoAnteriores(false);
      return;
    }
    setErroMensagens(false);
    const pagina = ((data as MetaMensagem[]) ?? []);
    const lista = [...pagina].reverse();
    if (loadMore) {
      const container = chatContainerRef.current;
      const oldH = container?.scrollHeight || 0;
      setMensagens(prev => {
        const ids = new Set(prev.map(m => m.id));
        const merged = [...lista.filter(m => !ids.has(m.id)), ...prev];
        msgCacheRef.current.set(contato.id, merged);
        return merged;
      });
      setPaginaAtual(p => p + 1);
      setTemMaisAnteriores(pagina.length === PAGE_SIZE);
      requestAnimationFrame(() => {
        if (container) container.scrollTop = container.scrollHeight - oldH;
      });
      setCarregandoAnteriores(false);
    } else {
      msgCacheRef.current.set(contato.id, lista);
      setMensagens(lista);
      setPaginaAtual(0);
      setTemMaisAnteriores(pagina.length === PAGE_SIZE);
      setCarregandoMsgs(false);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 50);
      // Abrir a conversa é apenas uma leitura visual. A pendência permanece no
      // banco e só é encerrada por uma resposta enviada com sucesso.
    }
  }, [paginaAtual]);

  useEffect(() => {
    setErroMensagens(false);
    if (contatoAtivo) {
      // Hidrata na hora com o cache (se houver) e revalida em background
      const cached = msgCacheRef.current.get(contatoAtivo.id);
      if (cached?.length) {
        setMensagens(cached);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 0);
      } else {
        setMensagens([]);
      }
      fetchMensagens(contatoAtivo, false);
    } else setMensagens([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contatoAtivo?.id]);





  // Refresh saúde da instância em background (no máx 1x a cada 30 min por instância aberta)
  useEffect(() => {
    if (!contatoAtivo?.instancia_id) return;
    const inst = instancias.find(i => i.id === contatoAtivo.instancia_id);
    if (!inst) return;
    const checkedAt = inst.saude_checked_at ? new Date(inst.saude_checked_at).getTime() : 0;
    if (checkedAt && Date.now() - checkedAt < 30 * 60 * 1000) return;
    (async () => {
      try {
        await supabase.functions.invoke('check-meta-instance-health', { body: { instancia_id: inst.id } });
        const { data } = await supabase.from('meta_whatsapp_instances')
          .select('id, nome, display_phone, ativo, saude_status, saude_quality, saude_name_status, saude_ban_info, saude_checked_at, estado_pool, pausa_automatica_ate, pausa_automatica_motivo')
          .eq('id', inst.id).maybeSingle();
        if (data) {
          setInstancias(prev => prev.map(p => p.id === inst.id ? { ...p, ...(data as MetaInstance) } : p));
        }
      } catch { /* silencioso — banner só aparece se houver problema */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contatoAtivo?.instancia_id]);

  // Mantém o cache em dia com o estado atual da conversa aberta
  useEffect(() => {
    if (contatoAtivo && mensagens.length) msgCacheRef.current.set(contatoAtivo.id, mensagens);
  }, [mensagens, contatoAtivo?.id]);

  // Realtime mensagens
  useEffect(() => {
    if (!contatoAtivo) return;
    const channel = supabase
      .channel(`meta-msgs-${contatoAtivo.id}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'meta_whatsapp_mensagens', filter: `instancia_id=eq.${contatoAtivo.instancia_id}` },
        (payload) => {
          const row = (payload.new || payload.old) as MetaMensagem;
          if (!row || row.instancia_id !== contatoAtivo.instancia_id) return;
          const rowDigits = String(row.telefone || '').replace(/\D/g, '');
          const atvDigits = String(contatoAtivo.telefone || '').replace(/\D/g, '');
          const rowSuf = rowDigits.length >= 8 ? rowDigits.slice(-8) : rowDigits;
          const atvSuf = atvDigits.length >= 8 ? atvDigits.slice(-8) : atvDigits;
          if (!rowSuf || !atvSuf || rowSuf !== atvSuf) return;
          if (payload.eventType === 'INSERT') {
            setMensagens(prev => prev.some(m => m.id === row.id) ? prev : [...prev, row]);
            const ajustarNaoLido = (c: MetaContato) => {
              if (c.id !== contatoAtivo.id) return c;
              if (row.direcao === 'saida' && row.status_envio !== 'erro' && (row as any).origem_envio !== 'iago') return { ...c, nao_lido: 0 };
              if (row.direcao === 'entrada') {
                return {
                  ...c,
                  nao_lido: Math.max((c.nao_lido || 0) + 1, 1),
                  ultima_msg_entrada_em: row.timestamp_msg,
                };
              }
              return c;
            };
            setContatos(prev => prev.map(ajustarNaoLido));
            setContatoAtivo(prev => prev ? ajustarNaoLido(prev) : prev);
            setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);
          } else if (payload.eventType === 'UPDATE') {
            setMensagens(prev => prev.map(m => m.id === row.id ? { ...m, ...row } : m));
            // Feedback quando a Meta recusa uma mídia enviada por nós.
            if (row.direcao === 'saida' && row.status_envio === 'erro') {
              const errMsg = (row as any).erro as string | undefined;
              if (row.tipo_conteudo === 'audio') {
                toast({
                  title: 'WhatsApp recusou o áudio',
                  description: errMsg || 'Grave novamente — o formato foi rejeitado pelo WhatsApp.',
                  variant: 'destructive',
                });
              } else if (errMsg) {
                toast({ title: 'Falha no envio', description: errMsg, variant: 'destructive' });
              }
            }
          }
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [contatoAtivo?.id, contatoAtivo?.instancia_id, contatoAtivo?.telefone, toast]);

  // Scroll infinito
  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container || !contatoAtivo) return;
    const onScroll = () => {
      if (container.scrollTop < 100 && temMaisAnteriores && !carregandoAnteriores && !carregandoMsgs && !erroMensagens) {
        fetchMensagens(contatoAtivo, true);
      }
    };
    container.addEventListener('scroll', onScroll);
    return () => container.removeEventListener('scroll', onScroll);
  }, [contatoAtivo, temMaisAnteriores, carregandoAnteriores, carregandoMsgs, erroMensagens, fetchMensagens]);

  // ============== Filtros derivados ==============
  const norm = (s: string) =>
    (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const suffix8 = (tel: string) => (tel || '').replace(/\D/g, '').slice(-8);

  // Carrega nomes do CRM por telefone sem varrer a tabela grande de devedores.
  useEffect(() => {
    (async () => {
      const semNome = contatos.filter(c => !c.nome_perfil && !c.nome && c.telefone);
      if (semNome.length === 0) return;
      const suffixes = Array.from(new Set(semNome.map(c => suffix8(c.telefone)).filter(Boolean)));
      const faltando = suffixes.filter(s => !(s in nomesCRM));
      if (faltando.length === 0) return;
      const { data } = await (supabase as any)
        .rpc('buscar_nomes_crm_por_telefone_suffix', { p_suffixes: faltando.slice(0, 200) });
      if (!data) return;
      setNomesCRM(prev => {
        const next = { ...prev };
        for (const s of faltando) if (!(s in next)) next[s] = '';
        for (const row of data as any[]) {
          const sfx = suffix8(row.suffix || '');
          if (sfx && row.nome && !next[sfx]) next[sfx] = row.nome;
        }
        return next;
      });
    })();
  }, [contatos]); // eslint-disable-line react-hooks/exhaustive-deps

  // Na caixa CERTIFICADO, resolve em lote a abertura do CNPJ pelo sufixo do telefone.
  // A consulta acompanha o carregamento normal da lista e não adiciona polling.
  useEffect(() => {
    if (currentFolderId !== FOLDER_CERTIFICADO_ID) {
      setAberturasCnpj(prev => Object.keys(prev).length === 0 ? prev : {});
      return;
    }
    const suffixes = Array.from(new Set(contatos.map(c => suffix8(c.telefone)).filter(Boolean)));
    const faltando = suffixes.filter(s => !(s in aberturasCnpj));
    if (faltando.length === 0) return;
    let cancelado = false;
    void (async () => {
      const { data } = await supabase.rpc('buscar_aberturas_cnpj_certificado_por_telefone', {
        p_suffixes: faltando.slice(0, 300),
      });
      if (cancelado || !data) return;
      setAberturasCnpj(prev => {
        const next = { ...prev };
        for (const s of faltando) if (!(s in next)) next[s] = '';
        for (const row of data as Array<{ suffix: string; data_abertura: string | null }>) {
          const sfx = suffix8(row.suffix || '');
          if (sfx && row.data_abertura) next[sfx] = row.data_abertura;
        }
        return next;
      });
    })();
    return () => { cancelado = true; };
  }, [contatos, currentFolderId, aberturasCnpj]);

  const [nowTick, setNowTick] = useState(Date.now());

  const isCaixaAquecimento = useMemo(() => {
    if (!currentFolderId) return false;
    const f = folders.find(x => x.id === currentFolderId);
    return !!f && /aquecimento/i.test(f.nome || '');
  }, [folders, currentFolderId]);

  const contatosFiltrados = useMemo(() => {
    const bRaw = busca.trim();
    const b = norm(bRaw);
    const bDigits = bRaw.replace(/\D/g, '');
    const bTemDigito = /\d/.test(bRaw);
    const bSuffix = bDigits.slice(-8);
    const ordenarPorAlerta = alertaEsperaAtivoNaCaixa && !isCaixaAquecimento;
    return contatos
      .filter(c => {
        if (b) {
          const nomeContato = norm(c.nome_perfil || c.nome || '');
          const nomeCRM = norm(nomesCRM[suffix8(c.telefone)] || '');
          const telDigits = (c.telefone || '').replace(/\D/g, '');
          const telSfx = telDigits.slice(-8);
          const matchTexto = nomeContato.includes(b) || (nomeCRM && nomeCRM.includes(b));
          const matchTel = bTemDigito && bDigits.length > 0 &&
            (telDigits.includes(bDigits) || (bSuffix.length >= 4 && telSfx.includes(bSuffix)));
          const instC = instancias.find(i => i.id === c.instancia_id);
          const instDigits = String((instC as any)?.display_phone || '').replace(/\D/g, '');
          const matchInst = (!!instC && norm(instC.nome || '').includes(b)) ||
            (bTemDigito && bDigits.length >= 4 && instDigits.includes(bDigits));
          if (!matchTexto && !matchTel && !matchInst) return false;
        }
        if (buscaTelefoneGlobal) return true;
        if (filtroLeitura === 'nao_lidas' && !(c.nao_lido > 0)) return false;
        if (separarCampanhas && !b) {
          const respondeu = !!c.ultima_msg_entrada_em || !!c.fixado;
          if (filtroLeitura === 'campanha' ? respondeu : !respondeu) return false;
        }
        if (filtroJanela24h) {
          if (!c.ultima_msg_entrada_em) return false;
          const fim = new Date(c.ultima_msg_entrada_em).getTime() + JANELA_24H_MS;
          if (fim - Date.now() <= 0) return false;
        }
        // Marcadores de Meus Clientes também já estão aplicados na consulta paginada.
        if (filtroQualifs.size > 0) {
          const qids = qualifPorContato[c.id] ?? [];
          if (!qids.some(id => filtroQualifs.has(id))) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (isCaixaAquecimento) {
          const ta = a.ultima_mensagem_em ? new Date(a.ultima_mensagem_em).getTime() : 0;
          const tb = b.ultima_mensagem_em ? new Date(b.ultima_mensagem_em).getTime() : 0;
          return tb - ta;
        }

        const isNM = (c: MetaContato) => /novo[\s_]*mundo/i.test(String((c as any).credor || ''));
        const prio = (c: MetaContato) => (c.prioridade_pagamento_em ? (isNM(c) ? 2 : 1) : 0);
        if (prio(a) !== prio(b)) return prio(b) - prio(a);
        if (prio(a)) return new Date(a.prioridade_pagamento_em!).getTime() - new Date(b.prioridade_pagamento_em!).getTime();
        if (currentFolderId === null) {
          const ua = janelaUrgente(a, nowTick) ? 1 : 0, ub = janelaUrgente(b, nowTick) ? 1 : 0;
          if (ua !== ub) return ub - ua;
          if (ua) return new Date(a.ultima_msg_entrada_em!).getTime() - new Date(b.ultima_msg_entrada_em!).getTime();
        }
        const rank = (c: MetaContato) => (c.fixado ? 0 : 1);
        const ra = rank(a), rb = rank(b);
        if (ra !== rb) return ra - rb;

        if (ordenarPorAlerta) {
          // Alertas de espera sobem: vermelho (30min+) > amarelo (15-30min) > resto
          const espera = (c: MetaContato) => {
            if (!c.ultima_msg_entrada_em) return { rank: 2, t: 0 };
            // Entrada nos últimos 10 min sempre sobe ao topo (mesmo já respondida)
            const tRecente = new Date(c.ultima_msg_entrada_em).getTime();
            if (nowTick - tRecente <= 10 * 60_000) return { rank: -1, t: -tRecente };
            const tEntrada = new Date(c.ultima_msg_entrada_em).getTime();
            const tUltima = c.ultima_mensagem_em ? new Date(c.ultima_mensagem_em).getTime() : 0;
            if (tUltima > tEntrada) return { rank: 2, t: 0 };
            const tDisp = c.sla_dispensado_em ? new Date(c.sla_dispensado_em).getTime() : 0;
            if (tDisp >= tEntrada) return { rank: 2, t: 0 };
            const min = Math.floor((nowTick - tEntrada) / 60_000);
            if (min >= 30) return { rank: 0, t: tEntrada };
            if (min >= 15) return { rank: 1, t: tEntrada };
            return { rank: 2, t: 0 };
          };
          const ea = espera(a), eb = espera(b);
          if (ea.rank !== eb.rank) return ea.rank - eb.rank;
          if (ea.rank !== 2) return ea.t - eb.t; // espera mais antiga primeiro
        }

        const ta = a.ultima_mensagem_em ? new Date(a.ultima_mensagem_em).getTime() : 0;
        const tb = b.ultima_mensagem_em ? new Date(b.ultima_mensagem_em).getTime() : 0;
        return tb - ta;
      });
  }, [contatos, busca, buscaTelefoneGlobal, filtroEtiqueta, contatoEtiquetas, filtroLeitura, nomesCRM, filtroJanela24h, modoMeusClientes, mcMarcadores, filtroQualifs, qualifPorContato, nowTick, instancias, alertaEsperaAtivoNaCaixa, isCaixaAquecimento, separarCampanhas, currentFolderId]);


  // Exportar "Meus Clientes" para Excel (telefones + marcadores)
  const baixarMeusClientesExcel = useCallback(async () => {
    if (!minhaEtiquetaId) {
      toast({ title: 'Nada para exportar', description: 'Nenhum cliente na lista atual.' });
      return;
    }
    setMcExportando(true);
    try {
      const { exportarParaExcel } = await import('@/lib/exportExcel');
      const iniIso = mcDataIni ? new Date(new Date(mcDataIni).setHours(0, 0, 0, 0)).toISOString() : null;
      const fimIso = mcDataFim ? new Date(new Date(mcDataFim).setHours(23, 59, 59, 999)).toISOString() : null;
      const todos: MetaContato[] = [];
      for (let offset = 0; ; offset += PAGE_CONTATOS) {
        const { data, error } = await supabase.rpc('meta_inbox_tagged_qualified_page', {
          p_etiquetas: [minhaEtiquetaId], p_qualificacoes: Array.from(mcMarcadores),
          p_instancia: filtroInstancia === 'todas' ? null : filtroInstancia,
          p_folder: null, p_filtrar_folder: false, p_arquivado: false, p_filtrar_arquivado: false,
          p_inicio: iniIso, p_fim: fimIso, p_limit: PAGE_CONTATOS, p_offset: offset,
        });
        if (error) throw error;
        const page = (data as MetaContato[]) ?? [];
        todos.push(...page);
        if (page.length < PAGE_CONTATOS) break;
      }
      const qualificacoesTodos: Record<string, string[]> = {};
      for (let offset = 0; offset < todos.length; offset += 300) {
        const { data, error } = await supabase.from('meta_contato_qualificacao')
          .select('contato_id, qualificacao_id').in('contato_id', todos.slice(offset, offset + 300).map(c => c.id));
        if (error) throw error;
        for (const row of data ?? []) (qualificacoesTodos[row.contato_id] ??= []).push(row.qualificacao_id);
      }
      const filtrados = todos;
      const nomeCaixa = (id?: string | null) => (id ? (folders.find(f => f.id === id)?.nome || '—') : 'Padrão');
      const linhas = filtrados.map(c => {
        const ids = qualificacoesTodos[c.id] ?? [];
        const sel = ids.map(id => qualificacoes.find(x => x.id === id)).filter(Boolean) as MetaQualificacao[];
        const qs = sel.filter(q => !q.parent_id).map(p => {
          const mots = sel.filter(m => m.parent_id === p.id).map(m => m.nome);
          return mots.length ? `${p.nome} (${mots.join(', ')})` : p.nome;
        });
        return {
          telefone: formatTelefone(c.telefone || ''),
          nome: nomeExibido(c),
          marcador: qs.length ? qs.join(', ') : 'Não qualificado',
          ultima: c.ultima_mensagem_em ? format(new Date(c.ultima_mensagem_em), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '',
          caixa: nomeCaixa(c.folder_id),
        };
      });
      await exportarParaExcel(
        linhas,
        [
          { chave: 'telefone', titulo: 'Telefone' },
          { chave: 'nome', titulo: 'Nome' },
          { chave: 'marcador', titulo: 'Marcador' },
          { chave: 'ultima', titulo: 'Última mensagem em' },
          { chave: 'caixa', titulo: 'Caixa de mensagens' },
        ],
        `meus-clientes-${format(new Date(), 'yyyy-MM-dd')}`,
      );
      toast({ title: 'Excel gerado', description: `${linhas.length} cliente(s) exportado(s).` });
    } catch (e: any) {
      toast({ title: 'Erro ao exportar', description: e?.message || 'Falha ao gerar o Excel', variant: 'destructive' });
    } finally {
      setMcExportando(false);
    }
  }, [minhaEtiquetaId, mcDataIni, mcDataFim, filtroInstancia, mcMarcadores, qualificacoes, nomesCRM, folders, toast]);



  // Prefetch da conversa do topo da lista (caso mais comum)
  useEffect(() => {
    const primeiro = contatosFiltrados?.[0];
    if (!primeiro || contatoAtivo || msgCacheRef.current.has(primeiro.id)) return;
    const t = setTimeout(async () => {
      const telDigits = String(primeiro.telefone || '').replace(/\D/g, '');
      const telSuffix = telDigits.length >= 8 ? telDigits.slice(-8) : telDigits;
      const { data } = await supabase.rpc('meta_mensagens_thread', {
        _instancia: primeiro.instancia_id,
        _suffix: telSuffix,
        _limit: PAGE_SIZE,
        _offset: 0,
      });
      if (data) msgCacheRef.current.set(primeiro.id, ((data as any[]) as MetaMensagem[]).slice().reverse());
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contatosFiltrados?.[0]?.id, contatoAtivo?.id]);


  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);


  const computeJanela = useCallback((ultimaEntradaIso?: string | null) => {
    if (!ultimaEntradaIso) return { status: 'fechada' as const, fim: 0, msRestante: 0 };
    const fim = new Date(ultimaEntradaIso).getTime() + JANELA_24H_MS;
    const msRestante = fim - nowTick;
    if (msRestante <= 0) return { status: 'fechada' as const, fim, msRestante: 0 };
    if (msRestante <= ALERTA_1H_MS) return { status: 'alerta' as const, fim, msRestante };
    return { status: 'aberta' as const, fim, msRestante };
  }, [nowTick]);

  // Tempo que o cliente está aguardando resposta (última mensagem da conversa é do cliente)
  const computeEspera = useCallback((ultimaEntradaIso?: string | null, ultimaMsgIso?: string | null, dispensadoIso?: string | null) => {
    if (!ultimaEntradaIso) return { nivel: 'ok' as const, min: 0 };
    const tEntrada = new Date(ultimaEntradaIso).getTime();
    const tUltima = ultimaMsgIso ? new Date(ultimaMsgIso).getTime() : 0;
    if (tUltima > tEntrada) return { nivel: 'ok' as const, min: 0 };
    // Marcado como "não precisa resposta" para esta última mensagem do cliente
    const tDisp = dispensadoIso ? new Date(dispensadoIso).getTime() : 0;
    if (tDisp >= tEntrada) return { nivel: 'ok' as const, min: 0 };
    const min = Math.floor((nowTick - tEntrada) / 60_000);
    if (min >= 30) return { nivel: 'critico' as const, min };
    if (min >= 15) return { nivel: 'alerta' as const, min };
    return { nivel: 'ok' as const, min };
  }, [nowTick]);

  // Marcar/desmarcar "não precisa resposta" (dispensa alerta e não lido até nova mensagem do cliente)
  const handleDispensarResposta = useCallback(async (contatoId: string, dispensar: boolean) => {
    const contato = contatos.find(c => c.id === contatoId);
    if (!contato) return;

    const valor = dispensar ? new Date().toISOString() : null;
    const ultimaEntrada = contato.ultima_msg_entrada_em ? new Date(contato.ultima_msg_entrada_em).getTime() : 0;
    const ultimaMensagem = contato.ultima_mensagem_em ? new Date(contato.ultima_mensagem_em).getTime() : 0;
    const aguardaResposta = ultimaEntrada > 0 && ultimaMensagem <= ultimaEntrada;
    const novoNaoLido = dispensar ? 0 : (aguardaResposta ? Math.max(contato.nao_lido || 0, 1) : contato.nao_lido);
    const anterior = { sla_dispensado_em: contato.sla_dispensado_em ?? null, nao_lido: contato.nao_lido };

    setContatos(prev => prev.map(c => c.id === contatoId ? { ...c, sla_dispensado_em: valor, nao_lido: novoNaoLido } : c));
    setContatoAtivo(prev => prev && prev.id === contatoId ? { ...prev, sla_dispensado_em: valor, nao_lido: novoNaoLido } : prev);
    const { error } = await (supabase as any).from('meta_whatsapp_contatos')
      .update({ sla_dispensado_em: valor, nao_lido: novoNaoLido }).eq('id', contatoId);
    if (error) {
      setContatos(prev => prev.map(c => c.id === contatoId ? { ...c, ...anterior } : c));
      setContatoAtivo(prev => prev && prev.id === contatoId ? { ...prev, ...anterior } : prev);
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  }, [contatos, toast]);



  const janelaInfo = useMemo(() => {
    const j = computeJanela(contatoAtivo?.ultima_msg_entrada_em);
    return {
      ...j,
      aberta: j.status !== 'fechada',
      expiraEm: j.fim ? new Date(j.fim).toISOString() : null,
    };
  }, [contatoAtivo, computeJanela]);

  const instAtiva = useMemo(() => instancias.find(i => i.id === contatoAtivo?.instancia_id), [instancias, contatoAtivo]);

  // Nova Conversa usa template HSM oficial: espelhos UAZAPI (Acionamento) ficam fora
  const instanciasOficiais = useMemo(
    () => instancias.filter(i => (i.provider ?? 'meta') === 'meta'),
    [instancias],
  );


  // ============== Envio ==============
  const enviar = async (textoCustom?: string) => {
    const raw = (textoCustom ?? '').trim();
    if (!contatoAtivo || !raw || enviando || envioTextoEmCurso.current) return;
    if (!janelaInfo.aberta) {
      toast({ title: 'Janela 24h fechada', description: 'Envie um template UTILITY em Envio Meta para reabrir.', variant: 'destructive' });
      return;
    }
    const contatoEnvio = contatoAtivo;
    const pendencia = pendenciasPagamento[contatoEnvio.id];
    const retomando = pendencia?.raw === raw;
    const fila = retomando ? pendencia.partes : partesMensagemPagamento(raw, formatarMensagemAtendente);
    if (pendencia && !retomando && fila.length > 1) {
      toast({ title: 'Envio anterior incompleto', description: 'Envie ou descarte a parte pendente antes de enviar outra cobrança.', variant: 'destructive' });
      return;
    }
    const replyTo = retomando ? pendencia.replyTo : respondendo?.wa_message_id;
    const replySnap = retomando ? pendencia.replySnap : respondendo?.conteudo;
    const atualizar = (fn: (prev: MetaMensagem[]) => MetaMensagem[]) => {
      if (activeThreadIdRef.current === contatoEnvio.id) setMensagens(fn);
    };
    envioTextoEmCurso.current = true;
    setEnviando(true); setRespondendo(null);
    try {
      const resultado = await enviarPartesSequenciais(fila, async (t, i) => {
        const tempId = `temp-${Date.now()}-${i}`;
        const tempMsg: MetaMensagem = {
          id: tempId, instancia_id: contatoEnvio.instancia_id, telefone: contatoEnvio.telefone,
          conteudo: t, direcao: 'saida', timestamp_msg: new Date().toISOString(),
          tipo_conteudo: 'texto', status_envio: 'enviando',
          wa_message_id_reply: i === 0 ? (replyTo || null) : null,
          conteudo_citado: i === 0 ? (replySnap || null) : null,
        };
        atualizar(prev => [...prev.filter(m => !(retomando && m.id.startsWith('temp-') && m.status_envio === 'erro' && m.conteudo === t)), tempMsg]);
        setTimeout(() => { if (activeThreadIdRef.current === contatoEnvio.id) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, 30);
        try {
          const { data, error } = await supabase.functions.invoke('send-whatsapp-meta-text', {
            body: {
              instancia_id: contatoEnvio.instancia_id, telefone: contatoEnvio.telefone || undefined,
              bsuid: contatoEnvio.bsuid || undefined, texto: t, user_id: user?.id,
              reply_to_wa_id: i === 0 ? replyTo : undefined,
              conteudo_citado: i === 0 ? replySnap : undefined,
            },
          });
          if (error) throw new Error(await invokeErrorMessage(error));
          if (!data?.success) throw new Error(data?.error || data?.detalhe || 'Falha ao enviar');
          const realId = (data as any)?.mensagem_id as string | null;
          atualizar(prev => {
            if (realId && prev.some(m => m.id === realId)) return prev.filter(m => m.id !== tempId);
            return prev.map(m => m.id === tempId ? { ...m, id: realId || tempId, wa_message_id: (data as any)?.waId || m.wa_message_id, status_envio: 'enviada' } : m);
          });
        } catch (e) {
          atualizar(prev => prev.map(m => m.id === tempId ? { ...m, status_envio: 'erro' } : m));
          throw e;
        }
      });
      if (resultado.erro) {
        if (fila.length > 1 || retomando) setPendenciasPagamento(prev => ({ ...prev, [contatoEnvio.id]: {
          raw, partes: resultado.pendentes,
          replyTo: resultado.enviados === 0 ? replyTo : undefined,
          replySnap: resultado.enviados === 0 ? replySnap : undefined,
        } }));
        toast({ title: resultado.enviados > 0 ? 'Mensagem do boleto enviada; PIX pendente' : 'Erro ao enviar',
          description: humanizarErroEnvio(resultado.erro instanceof Error ? resultado.erro.message : String(resultado.erro)), variant: 'destructive', duration: 12000 });
      } else if (retomando) {
        setPendenciasPagamento(prev => { const proximo = { ...prev }; delete proximo[contatoEnvio.id]; return proximo; });
      }
    } finally { envioTextoEmCurso.current = false; setEnviando(false); }
  };

  const audioRec = useMetaAudioRecorder({
    instanciaId: contatoAtivo?.instancia_id || '',
    telefone: contatoAtivo?.telefone || '',
    bsuid: contatoAtivo?.bsuid || undefined,
    userId: user?.id,
    replyToWaId: respondendo?.wa_message_id || undefined,
    conteudoCitado: respondendo?.conteudo || undefined,
    onSent: () => setRespondendo(null),
  });

  const iniciarGravacaoModo = async (modo: 'audio' | 'transcrito') => {
    if (!contatoAtivo || !janelaInfo.aberta) return;
    setModoGravacao(modo);
    await audioRec.iniciarGravacao();
  };

  const finalizarGravacao = async () => {
    if (modoGravacao === 'transcrito') {
      const texto = await audioRec.transcreverGravacao();
      if (texto) {
        if (composerRef.current) {
          composerRef.current.appendText(texto);
        } else {
          setPendingTranscricao(texto);
        }
      }
    } else {
      await audioRec.enviarGravacao();
    }
  };

  const enviarMidia = async (file: File, caption?: string) => {
    if (!contatoAtivo) return;
    if (!janelaInfo.aberta) {
      toast({ title: 'Janela 24h expirada', variant: 'destructive' });
      return;
    }
    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');
    const isVideo = file.type.startsWith('video/');
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isDocument = DOCUMENT_EXTENSIONS.includes(ext);
    if (!isImage && !isAudio && !isVideo && !isDocument) {
      toast({ title: 'Arquivo inválido', description: 'Envie imagem, áudio, vídeo, PDF, Word, Excel, PowerPoint ou texto.', variant: 'destructive' });
      return;
    }
    if (isDocument && file.size > MAX_DOCUMENT_BYTES) {
      toast({ title: 'Documento muito grande', description: 'O limite para documentos é 100 MB.', variant: 'destructive' });
      return;
    }
    setEnviandoArquivo(true);
    try {
      const path = `${contatoAtivo.instancia_id}/${contatoAtivo.telefone || contatoAtivo.bsuid}/${Date.now()}.${ext}`;
      const mediaSignedUrl = await uploadInboxMedia(path, file, file.type);
      const type = isImage ? 'image' : isAudio ? 'audio' : isVideo ? 'video' : 'document';
      const { data, error } = await supabase.functions.invoke('send-whatsapp-meta-media', {
        body: {
          instancia_id: contatoAtivo.instancia_id,
          telefone: contatoAtivo.telefone || undefined,
          bsuid: contatoAtivo.bsuid || undefined,
          media_url: mediaSignedUrl,
          type,
          file_name: file.name,
          caption: caption || undefined,
          user_id: user?.id,
          reply_to_wa_id: respondendo?.wa_message_id,
          conteudo_citado: respondendo?.conteudo,
        },
      });
      if (error) throw new Error(await invokeErrorMessage(error));
      if (!data?.success) throw new Error(data?.error || 'Falha');
      setRespondendo(null);
      setArquivoParaConfirmar(null);
    } catch (e: any) {
      toast({ title: 'Erro ao enviar mídia', description: humanizarErroEnvio(e.message, 'midia'), variant: 'destructive', duration: 12000 });
    } finally {
      setEnviandoArquivo(false);
    }
  };

  // Helper: valida tipo e abre confirmação em vez de enviar direto.
  const solicitarConfirmacaoArquivo = (file: File) => {
    if (!contatoAtivo) return;
    if (!janelaInfo.aberta) {
      toast({ title: 'Janela 24h expirada', variant: 'destructive' });
      return;
    }
    const isImage = file.type.startsWith('image/');
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isDocument = DOCUMENT_EXTENSIONS.includes(ext);
    const isAudio = file.type.startsWith('audio/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isDocument && !isAudio && !isVideo) {
      toast({ title: 'Arquivo inválido', description: 'Envie imagem, áudio, vídeo, PDF, Word, Excel, PowerPoint ou texto.', variant: 'destructive' });
      return;
    }
    if (isDocument && file.size > MAX_DOCUMENT_BYTES) {
      toast({ title: 'Documento muito grande', description: 'O limite para documentos é 100 MB.', variant: 'destructive' });
      return;
    }
    setArquivoParaConfirmar(file);
  };


  const onPaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items; if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        e.preventDefault();
        const f = items[i].getAsFile();
        if (f) solicitarConfirmacaoArquivo(new File([f], `clipboard-${Date.now()}.png`, { type: f.type }));
        return;
      }
    }
  };

  // ============== Ações conversa ==============
  const handleFixar = async (id: string, fix: boolean) => {
    await supabase.from('meta_whatsapp_contatos').update({ fixado: fix }).eq('id', id);
  };
  const handleMarcarNaoLida = (id: string) => {
    setContatos(prev => prev.map(c => c.id === id ? { ...c, nao_lido: Math.max(c.nao_lido || 0, 1), sla_dispensado_em: null } : c));
    setContatoAtivo(prev => prev?.id === id ? { ...prev, nao_lido: Math.max(prev.nao_lido || 0, 1), sla_dispensado_em: null } : prev);
  };
  const handleMarcarNaoCliente = async (contato: MetaContato) => {
    if (!window.confirm(`Marcar ou desfazer ${formatTelefone(contato.telefone)} como “Não é o cliente”?`)) return;
    const { data, error } = await (supabase as any).rpc('marcar_meta_contato_nao_cliente', { _contato_id: contato.id });
    if (error) {
      toast({ title: 'Não foi possível marcar o contato', description: error.message, variant: 'destructive' });
      return;
    }
    if (data?.acao === 'desfeito') {
      setContatosNaoCliente(prev => {
        const next = new Set(prev);
        next.delete(contato.id);
        return next;
      });
      toast({ title: 'Marcação desfeita', description: 'O número foi retirado da blacklist.' });
      return;
    }
    if (data?.acao === 'ja_bloqueado') {
      toast({ title: 'Número já está na blacklist', description: 'O bloqueio anterior foi mantido.' });
      return;
    }
    setContatosNaoCliente(prev => new Set(prev).add(contato.id));
    toast({ title: 'Contato adicionado à blacklist', description: 'Este número será retirado das próximas listas do Envio Meta.' });
  };
  const handleEtiquetaToggle = (cId: string, eId: string, ativo: boolean) => {
    setContatoEtiquetas(prev => {
      const ids = prev[cId] || [];
      return { ...prev, [cId]: ativo ? [...ids, eId] : ids.filter(x => x !== eId) };
    });
  };
  const handleExcluirConversa = async (id: string) => {
    const c = contatos.find(x => x.id === id);
    if (!c) return;
    // Conversa com resposta do cliente nunca é excluída.
    if (c.ultima_msg_entrada_em) {
      toast({
        title: 'Conversa protegida',
        description: 'Esta conversa tem resposta do cliente e não pode ser excluída.',
      });
      return;
    }
    if (!isAdmin) {
      toast({
        title: 'Sem permissão',
        description: 'Apenas o admin pode excluir conversas.',
        variant: 'destructive',
      });
      return;
    }
    if (!confirm('Excluir DEFINITIVAMENTE esta conversa e todas as mensagens? Esta ação não pode ser desfeita.')) return;
    await supabase.from('meta_whatsapp_mensagens').delete()
      .eq('instancia_id', c.instancia_id).eq('telefone', c.telefone);
    await supabase.from('meta_whatsapp_contatos').delete().eq('id', id);
    if (contatoAtivo?.id === id) setContatoAtivo(null);
    toast({ title: 'Conversa excluída' });
  };


  const definirCredorContato = async (id: string, slug: string | null) => {
    const { error } = await supabase.from('meta_whatsapp_contatos').update({ credor: slug }).eq('id', id);
    if (error) { toast({ title: 'Falha ao salvar credor', description: error.message, variant: 'destructive' }); return; }
    setContatos(prev => prev.map(c => (c.id === id ? { ...c, credor: slug } : c)));
    setContatoAtivo(prev => (prev && prev.id === id ? { ...prev, credor: slug } : prev));
  };

  // Multi-seleção
  const toggleSel = (id: string) => {
    setSelecionados(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };
  const sairMultipla = () => { setSelMultipla(false); setSelecionados(new Set()); };
  const dispensarSelecionados = async () => {
    if (selecionados.size === 0) return;
    const ids = Array.from(selecionados);
    const idSet = new Set(ids);
    const valor = new Date().toISOString();
    const anteriores = new Map(contatos.filter(c => idSet.has(c.id)).map(c => [c.id, { sla_dispensado_em: c.sla_dispensado_em ?? null, nao_lido: c.nao_lido }]));
    setContatos(prev => prev.map(c => idSet.has(c.id) ? { ...c, sla_dispensado_em: valor, nao_lido: 0 } : c));
    setContatoAtivo(prev => prev && idSet.has(prev.id) ? { ...prev, sla_dispensado_em: valor, nao_lido: 0 } : prev);
    const { error } = await (supabase as any).from('meta_whatsapp_contatos')
      .update({ sla_dispensado_em: valor, nao_lido: 0 }).in('id', ids);
    if (error) {
      setContatos(prev => prev.map(c => anteriores.has(c.id) ? { ...c, ...anteriores.get(c.id)! } : c));
      setContatoAtivo(prev => prev && anteriores.has(prev.id) ? { ...prev, ...anteriores.get(prev.id)! } : prev);
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: `${ids.length} conversa(s) marcada(s) como "não precisa de resposta"` });
    sairMultipla();
  };
  const excluirSelecionados = async () => {
    if (selecionados.size === 0) return;
    const ids = Array.from(selecionados);
    const cs = contatos.filter(c => ids.includes(c.id));
    const protegidas = cs.filter(c => !!c.ultima_msg_entrada_em);
    const excluiveis = cs.filter(c => !c.ultima_msg_entrada_em);

    if (!isAdmin) {
      toast({
        title: 'Sem permissão',
        description: 'Apenas o admin pode excluir conversas.',
        variant: 'destructive',
      });
      return;
    }
    if (excluiveis.length > 0) {
      if (!confirm(`Excluir DEFINITIVAMENTE ${excluiveis.length} conversa(s) sem resposta do cliente?`)) { sairMultipla(); return; }
      for (const c of excluiveis) {
        await supabase.from('meta_whatsapp_mensagens').delete().eq('instancia_id', c.instancia_id).eq('telefone', c.telefone);
      }
      await supabase.from('meta_whatsapp_contatos').delete().in('id', excluiveis.map(c => c.id));
    }
    if (protegidas.length > 0) {
      toast({
        title: 'Conversas protegidas preservadas',
        description: `${protegidas.length} conversa(s) com resposta do cliente não foram excluídas.`,
      });
    }
    sairMultipla();
  };


  // ============== Render ==============
  return (
    <AppLayout>
      <div className={cn(tema === 'dark' && 'dark')}>
      <div className="flex h-[calc(100dvh-4rem)] gap-0 overflow-hidden bg-background text-foreground">
        {/* Sidebar */}
        <div className={cn(
          'w-full sm:w-[360px] sm:min-w-[360px] sm:max-w-[360px] border-r flex-col bg-card overflow-hidden',
          contatoAtivo ? 'hidden sm:flex' : 'flex',
        )}>
          <div className={cn('border-b space-y-2', filtrosRecolhidos ? 'p-2' : 'p-3')}>
            <div className="flex justify-end">
              <button
                onClick={() => setFiltrosRecolhidos(v => !v)}
                className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-accent"
                title={filtrosRecolhidos ? 'Mostrar filtros e caixas' : 'Minimizar filtros e caixas'}
              >
                {filtrosRecolhidos ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
                {tr(filtrosRecolhidos ? 'Mostrar filtros' : 'Minimizar filtros')}
              </button>
            </div>
            {!filtrosRecolhidos && (
            <>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-semibold flex-1">{tr('Inbox API Oficial Meta')}</h2>
              <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-500">{tr('Oficial')}</Badge>
              {!isClienteUsa && <NotificacoesCpfBell />}
               {isAdmin && <NaoClienteBell />}
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={toggleTema} title={tema === 'dark' ? 'Modo claro' : 'Modo escuro'}>
                {tema === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setNovaConversaOpen(true)} title={tr('Nova conversa')}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <Select value={filtroInstancia} onValueChange={setFiltroInstancia}>
              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Número Meta" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">{tr('Todos')} ({instancias.length})</SelectItem>
                {instancias.map(i => (
                  <SelectItem key={i.id} value={i.id}>{i.nome || i.display_phone || i.id.slice(0, 8)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input value={busca} onChange={e => { contatosRequestRef.current += 1; setErroBuscaTelefone(false); setBusca(e.target.value); }} placeholder={tr('Buscar por nome ou telefone...')}
                  className="pl-7 h-8 text-xs" />
              </div>
              <Popover open={filtroEtOpen} onOpenChange={setFiltroEtOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant={filtroEtiqueta.size > 0 ? 'default' : 'outline'}
                    size="sm"
                    className="h-8 px-2 gap-1"
                    title={tr('Filtrar por etiquetas')}
                    aria-label={tr('Filtrar por etiquetas')}
                  >
                    <Tag className="h-3.5 w-3.5" />
                    {filtroEtiqueta.size > 0 && <span className="text-[10px] leading-none">{filtroEtiqueta.size}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-2" align="end">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-muted-foreground">{tr('Etiquetas')}</span>
                    {filtroEtiqueta.size > 0 && (
                      <button
                        onClick={() => setFiltroEtiqueta(new Set())}
                        className="text-[11px] text-primary hover:underline"
                      >
                        {tr('Limpar')}
                      </button>
                    )}
                  </div>
                  <div
                    className="label-filter-scroll max-h-[min(420px,calc(100vh-10rem))] min-h-0 overflow-y-auto overscroll-contain pr-1"
                    style={{ scrollbarWidth: 'auto', scrollbarColor: 'hsl(var(--muted-foreground)) hsl(var(--muted))' }}
                    onWheel={(event) => event.stopPropagation()}
                    onTouchMove={(event) => event.stopPropagation()}
                  >
                  {etiquetasAtivas.map(et => {
                    const emEdicao = editEtId === et.id;
                    const selecionada = filtroEtiqueta.has(et.id);
                    if (emEdicao) {
                      return (
                        <div key={et.id} className="p-2 rounded bg-accent/50 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: editEtCor }} />
                            <span className="text-xs truncate flex-1">{et.nome}</span>
                          </div>
                          <div className="flex gap-1 flex-wrap">
                            {CORES_ETIQUETA.map(c => (
                              <button key={c} onClick={() => setEditEtCor(c)}
                                className="h-5 w-5 rounded-full border-2 transition-transform"
                                style={{ backgroundColor: c, borderColor: editEtCor === c ? 'hsl(var(--foreground))' : 'transparent', transform: editEtCor === c ? 'scale(1.15)' : 'scale(1)' }} />
                            ))}
                            <input type="color" aria-label={tr('Escolher outra cor')} title={tr('Escolher qualquer cor')}
                              className="h-5 w-5 cursor-pointer rounded-full border-0 bg-transparent p-0"
                              value={/^#[0-9a-f]{6}$/i.test(editEtCor) ? editEtCor : '#25D366'}
                              onChange={(e) => setEditEtCor(e.target.value)} />
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" className="h-6 flex-1 text-xs" onClick={async () => {
                              const { error } = currentFolderId && podeAdministrarCaixaAtual
                                ? await (supabase as any).rpc('meta_etiqueta_caixa_salvar', {
                                    _folder: currentFolderId,
                                    _etiqueta: et.id,
                                    _nome: et.nome,
                                    _cor: editEtCor,
                                    _ativa: et.ativa !== false,
                                  })
                                : await supabase.from('meta_whatsapp_etiquetas').update({ cor: editEtCor }).eq('id', et.id);
                              if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
                              setEditEtId(null); fetchEtiquetas();
                            }}>{tr('Salvar')}</Button>
                            <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setEditEtId(null)}>{tr('Cancelar')}</Button>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div key={et.id}
                        className={cn('w-full flex items-center gap-2 text-xs px-2 py-1.5 rounded hover:bg-accent group', selecionada && 'bg-accent')}>
                        <button
                          onClick={() => setFiltroEtiqueta(prev => {
                            const n = new Set(prev);
                            if (n.has(et.id)) n.delete(et.id); else n.add(et.id);
                            return n;
                          })}
                          className="flex items-center gap-2 flex-1 min-w-0 text-left">
                          {selecionada ? (
                            <CheckSquare className="h-3.5 w-3.5 text-primary shrink-0" />
                          ) : (
                            <Square className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          )}
                          <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: et.cor }} />
                          <span className="truncate">{et.nome}</span>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setEditEtId(et.id); setEditEtCor(et.cor); }}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:bg-background rounded"
                          title={tr('Editar cor')}>
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                  </div>
                  <button
                    onClick={() => { setFiltroEtOpen(false); setEtiquetasConfigOpen(false); setEtiquetasOpen(true); }}
                    className="w-full flex items-center gap-2 text-xs px-2 py-1.5 mt-1 rounded border border-dashed border-border hover:bg-accent text-primary font-medium">
                    <Plus className="h-3.5 w-3.5" />
                    {tr('Criar Etiqueta')}
                  </button>
                  <button
                    onClick={() => { setFiltroEtOpen(false); setEtiquetasOpen(false); setEtiquetasConfigOpen(true); }}
                    className="w-full flex items-center gap-2 text-xs px-2 py-1.5 mt-1 rounded border border-border hover:bg-accent font-medium">
                    <Settings2 className="h-3.5 w-3.5" />
                    {tr('Configuração de etiquetas')}
                  </button>
                </PopoverContent>

              </Popover>
              <Popover open={filtroQualifOpen} onOpenChange={setFiltroQualifOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant={filtroQualifs.size > 0 ? 'default' : 'outline'}
                    size="sm"
                    className="h-8 px-2 gap-1"
                    title={tr('Filtrar por qualificações')}
                    aria-label={tr('Filtrar por qualificações')}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {filtroQualifs.size > 0 && <span className="text-[10px] leading-none">{filtroQualifs.size}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-60 p-2" align="end">
                  <div className="space-y-1 max-h-72 overflow-y-auto overscroll-contain">
                    {qualificacoes.filter(q => q.ativo && !q.parent_id).length === 0 && (
                      <p className="text-[11px] text-muted-foreground">{tr('Nenhuma qualificação ativa.')}</p>
                    )}
                    {qualificacoes.filter(q => q.ativo && !q.parent_id).flatMap(p => [
                      p,
                      ...qualificacoes.filter(m => m.ativo && m.parent_id === p.id),
                    ]).map(q => {
                      const on = filtroQualifs.has(q.id);
                      return (
                        <button
                          key={q.id}
                          onClick={() => setFiltroQualifs(prev => {
                            const n = new Set(prev);
                            if (n.has(q.id)) n.delete(q.id); else n.add(q.id);
                            return n;
                          })}
                          className={cn(
                            'flex w-full items-center gap-2 rounded px-2 py-1 text-xs hover:bg-accent',
                            on && 'bg-primary/10',
                            q.parent_id && 'pl-5',
                          )}
                        >
                          {on ? <CheckSquare className="h-3.5 w-3.5 text-primary shrink-0" /> : <Square className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: q.cor }} />
                          <span className="truncate">{q.nome}</span>
                        </button>
                      );
                    })}
                  </div>
                  {filtroQualifs.size > 0 && (
                    <Button variant="ghost" size="sm" className="w-full h-7 text-[11px] mt-1" onClick={() => setFiltroQualifs(new Set())}>
                      {tr('Limpar qualificações')}
                    </Button>
                  )}
                  {(isAdmin || !!usaLang) && (
                    <button
                      onClick={() => { setFiltroQualifOpen(false); setQualifContatoAlvo(null); setQualifGerenciar(true); setQualifDialogOpen(true); }}
                      className="w-full flex items-center gap-2 text-xs px-2 py-1.5 mt-1 rounded border border-border hover:bg-accent font-medium">
                      <Settings2 className="h-3.5 w-3.5" />
                      {tr('Gerenciar qualificações')}
                    </button>
                  )}
                </PopoverContent>
              </Popover>
              <Button
                variant={filtroJanela24h ? 'default' : 'outline'}
                size="sm"
                className="h-8 px-2"
                onClick={() => setFiltroJanela24h(v => !v)}
                title={tr('Filtrar conversas com janela 24h ativa (verde/amarela)')}
              >
                <Clock className={cn('h-3.5 w-3.5', !filtroJanela24h && 'text-green-600')} />
              </Button>
            </div>
            {/* Filtros da caixa */}
            <div className="flex gap-1 bg-muted/40 p-0.5 rounded">
              <button onClick={() => setFiltroLeitura('todas')}
                className={cn('flex-1 text-xs py-1 rounded transition', filtroLeitura === 'todas' ? 'bg-background shadow-sm' : 'text-muted-foreground')}>
                {tr('Conversas todas')}
              </button>
              <button onClick={() => setFiltroLeitura('nao_lidas')}
                className={cn('flex-1 text-xs py-1 rounded transition', filtroLeitura === 'nao_lidas' ? 'bg-background shadow-sm' : 'text-muted-foreground')}>
                {tr('Não lidas')}
              </button>
              {separarCampanhas && (
                <button onClick={() => setFiltroLeitura('campanha')}
                  title={tr('Clientes que receberam campanha e ainda não responderam')}
                  className={cn('flex-1 text-xs py-1 rounded transition', filtroLeitura === 'campanha' ? 'bg-background shadow-sm' : 'text-muted-foreground')}>
                  Envios de campanha
                </button>
              )}
            </div>
            {/* Meus Clientes */}
            <div className="space-y-1.5">
              {!isClienteUsa && <Button
                variant={modoMeusClientes ? 'default' : 'outline'}
                size="sm"
                className="w-full h-8 text-xs"
                onClick={() => setModoMeusClientes(v => !v)}
                title={tr('Todas as conversas com a minha etiqueta de atendente')}
              >
                <Users className="h-3.5 w-3.5 mr-1" /> {tr('Meus Clientes')}
              </Button>}
              {modoMeusClientes && (
                <div className="space-y-1.5 rounded border border-dashed p-2">
                  {!minhaEtiquetaId && (
                    <p className="text-[11px] text-muted-foreground">
                      Nenhuma etiqueta de atendente encontrada para o seu login.
                    </p>
                  )}
                  <div className="flex items-center gap-1">
                    {currentFolderId === FOLDER_CERTIFICADO_ID ? (
                      <span className="inline-flex items-center rounded border px-1.5 py-0.5 font-medium text-foreground/90">
                        Abertura do CNPJ: {(() => {
                          const data = aberturasCnpj[suffix8(contatoAtivo.telefone)];
                          if (!data) return 'não informada';
                          const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(data);
                          return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : data;
                        })()}
                      </span>
                    ) : <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-[11px] justify-start">
                          {mcDataIni ? format(mcDataIni, 'dd/MM/yy') : 'Data inicial'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarPicker mode="single" selected={mcDataIni} onSelect={setMcDataIni} initialFocus locale={ptBR} className="p-3 pointer-events-auto" />
                      </PopoverContent>
                    </Popover>}
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-[11px] justify-start">
                          {mcDataFim ? format(mcDataFim, 'dd/MM/yy') : 'Data final'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarPicker mode="single" selected={mcDataFim} onSelect={setMcDataFim} initialFocus locale={ptBR} className="p-3 pointer-events-auto" />
                      </PopoverContent>
                    </Popover>
                    {(mcDataIni || mcDataFim) && (
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setMcDataIni(undefined); setMcDataFim(undefined); }} title={tr('Limpar datas')}>
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  <Popover open={mcMarcadoresOpen} onOpenChange={setMcMarcadoresOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className="w-full h-7 text-[11px] justify-between">
                        <span>
                          {mcMarcadores.size === 0 ? 'Todos os marcadores' : `${mcMarcadores.size} marcador(es)`}
                        </span>
                        <ChevronDown className="h-3 w-3" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-56 p-2" align="start">
                      <div className="space-y-1 max-h-60 overflow-y-auto">
                        {qualificacoes.filter(q => q.ativo && !q.parent_id).length === 0 && (
                          <p className="text-[11px] text-muted-foreground">{tr('Nenhuma qualificação ativa.')}</p>
                        )}
                        {qualificacoes.filter(q => q.ativo && !q.parent_id).flatMap(p => [
                          p,
                          ...qualificacoes.filter(m => m.ativo && m.parent_id === p.id),
                        ]).map(q => {
                          const on = mcMarcadores.has(q.id);
                          return (
                            <button
                              key={q.id}
                              onClick={() => setMcMarcadores(prev => {
                                const n = new Set(prev);
                                if (n.has(q.id)) n.delete(q.id); else n.add(q.id);
                                return n;
                              })}
                              className={cn(
                                'flex w-full items-center gap-2 rounded px-2 py-1 text-xs hover:bg-accent',
                                on && 'bg-primary/10',
                                q.parent_id && 'pl-5',
                              )}
                            >
                              {on ? <CheckSquare className="h-3.5 w-3.5 text-primary" /> : <Square className="h-3.5 w-3.5 text-muted-foreground" />}
                              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: q.cor }} />
                              <span className="truncate">{q.nome}</span>
                            </button>
                          );
                        })}
                      </div>
                      {mcMarcadores.size > 0 && (
                        <Button variant="ghost" size="sm" className="w-full h-7 text-[11px] mt-1" onClick={() => setMcMarcadores(new Set())}>
                          Limpar marcadores
                        </Button>
                      )}
                    </PopoverContent>
                  </Popover>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-7 text-[11px]"
                    disabled={mcExportando}
                    onClick={baixarMeusClientesExcel}
                  >
                    {mcExportando
                      ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Gerando...</>
                      : <><Download className="h-3 w-3 mr-1" /> Baixar Excel ({contatosFiltrados.length})</>}
                  </Button>
                </div>

              )}
            </div>
            {/* Caixas de mensagens */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => { void atualizarCaixas(); }}
                disabled={caixasCarregando || listaRecarregando}
                className="text-[11px] px-1.5 py-1 rounded border border-transparent bg-muted/40 text-muted-foreground hover:bg-accent disabled:opacity-60"
                title={tr('Atualizar caixas de mensagens')}
                aria-label={tr('Atualizar caixas de mensagens')}
              >
                <RefreshCw className={cn('h-3 w-3', (caixasCarregando || listaRecarregando) && 'animate-spin')} />
              </button>
              {podeVerPadrao && (
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <button
                      onClick={() => { escolhaManualFolderRef.current = true; setCurrentFolderId(null); }}
                      className={cn(
                        'text-[11px] px-2 py-1 rounded border transition',
                        currentFolderId === null ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted/40 text-muted-foreground border-transparent hover:bg-accent',
                      )}
                      title={tr('Caixa padrão (mensagens da equipe)')}
                    >
                      Padrão
                    </button>
                  </ContextMenuTrigger>
                  {(isAdmin || adminPadrao) && (
                    <ContextMenuContent>
                      <ContextMenuItem onClick={() => setAcessoFolder({ id: null, nome: 'Padrão' })}>
                        <Users className="h-4 w-4 mr-2" /> Atendentes desta caixa
                      </ContextMenuItem>
                      {isAdmin && (
                        <ContextMenuItem onClick={() => setConfigFolder({ id: null, nome: 'Padrão' })}>
                          <Settings2 className="h-4 w-4 mr-2" /> Configurar caixa
                        </ContextMenuItem>
                      )}
                    </ContextMenuContent>
                  )}
                </ContextMenu>
              )}
              {foldersVisiveis.map((f) => {
                const podeGerenciar = isAdmin || f.owner_id === user?.id || adminCaixas.has(f.id);

                return (
                  <ContextMenu key={f.id}>
                    <ContextMenuTrigger asChild>
                      <button
                        onClick={() => { escolhaManualFolderRef.current = true; setCurrentFolderId(f.id); }}
                        className={cn(
                          'text-[11px] px-2 py-1 rounded border transition',
                          currentFolderId === f.id ? 'text-white border-transparent' : 'bg-muted/40 border-transparent hover:bg-accent',
                        )}
                        style={currentFolderId === f.id ? { backgroundColor: f.cor } : undefined}
                        title={f.nome}
                      >
                        {f.nome}
                      </button>
                    </ContextMenuTrigger>
                    <ContextMenuContent>
                      <ContextMenuItem onClick={() => ocultarCaixa(f.id)}>
                        <EyeOff className="h-4 w-4 mr-2" /> Ocultar caixa
                      </ContextMenuItem>
                      {podeGerenciar && (
                        <>
                        <ContextMenuSeparator />
                        <ContextMenuItem onClick={() => setAcessoFolder({ id: f.id, nome: f.nome })}>
                          <Users className="h-4 w-4 mr-2" /> Atendentes desta caixa
                        </ContextMenuItem>
                        <ContextMenuItem onClick={() => setConfigFolder({ id: f.id, nome: f.nome })}>
                          <Settings2 className="h-4 w-4 mr-2" /> Configurar caixa
                        </ContextMenuItem>
                        <ContextMenuItem onClick={() => setNumerosFolder({ id: f.id, nome: f.nome })}>
                          <Smartphone className="h-4 w-4 mr-2" /> Números conectados
                        </ContextMenuItem>

                        {f.nome.trim().toUpperCase() === 'IA' && (
                          <ContextMenuItem onClick={() => setIaConfigOpen(true)}>
                            <Bot className="h-4 w-4 mr-2" /> Configurar IA
                          </ContextMenuItem>
                        )}
                        <ContextMenuSeparator />
                        <ContextMenuItem onClick={() => handleApagarCaixa(f)} className="text-destructive focus:text-destructive">
                          <Trash2 className="h-4 w-4 mr-2" /> Apagar caixa
                        </ContextMenuItem>
                        </>
                      )}
                    </ContextMenuContent>
                  </ContextMenu>
                );
              })}
              {isAdmin && foldersVisiveis.some((f) => f.id === currentFolderId && f.nome.trim().toUpperCase() === 'IA') && (
                <button
                  onClick={() => setIaConfigOpen(true)}
                  className="text-[11px] px-2 py-1 rounded border border-dashed border-primary/50 text-primary hover:bg-accent flex items-center gap-1"
                  title={tr('Configurar modelos e regras da IA')}
                >
                  <Bot className="h-3 w-3" /> Configurar IA
                </button>
              )}

              {!podeVerPadrao && foldersVisiveis.length === 0 && (
                <span className="text-[11px] text-muted-foreground">
                  {tr('Sem caixa de mensagens atribuída — fale com o administrador.')}
                </span>
              )}

              {foldersOcultos.length > 0 && (
                <ContextMenu>
                  <Popover>
                    <ContextMenuTrigger asChild>
                      <PopoverTrigger asChild>
                        <button
                          className="text-[11px] px-2 py-1 rounded border border-dashed border-border hover:bg-accent text-muted-foreground flex items-center gap-1"
                          title={tr('Caixas ocultas')}
                        >
                          <EyeOff className="h-3 w-3" /> Caixas Ocultas ({foldersOcultos.length})
                        </button>
                      </PopoverTrigger>
                    </ContextMenuTrigger>
                    <PopoverContent align="start" className="w-56 p-1">
                      <div className="px-2 py-1 text-[10px] text-muted-foreground">Clique para abrir · botão direito para desocultar</div>
                      {foldersOcultos.map((f) => (
                        <ContextMenu key={f.id}>
                          <ContextMenuTrigger asChild>
                            <button
                              onClick={() => { escolhaManualFolderRef.current = true; setCurrentFolderId(f.id); }}
                              className={cn('w-full text-left text-xs px-2 py-1.5 rounded hover:bg-accent flex items-center gap-2', currentFolderId === f.id && 'bg-accent')}
                            >
                              <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: f.cor }} />
                              <span className="truncate">{f.nome}</span>
                            </button>
                          </ContextMenuTrigger>
                          <ContextMenuContent>
                            <ContextMenuItem onClick={() => desocultarCaixa(f.id)}>
                              <Eye className="h-4 w-4 mr-2" /> Desocultar
                            </ContextMenuItem>
                          </ContextMenuContent>
                        </ContextMenu>
                      ))}
                    </PopoverContent>
                  </Popover>
                  <ContextMenuContent>
                    <ContextMenuItem onClick={() => salvarOcultas([])}>
                      <Eye className="h-4 w-4 mr-2" /> Desocultar todas
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              )}

              <button
                onClick={() => setFoldersDialogOpen(true)}
                className="text-[11px] px-1.5 py-1 rounded border border-dashed border-border hover:bg-accent text-muted-foreground"
                title={tr('Gerenciar caixas de mensagens')}
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            </>
            )}

            {selMultipla && (
              <div className="flex items-center gap-1 bg-primary/10 rounded p-1.5">
                <span className="text-xs flex-1">{selecionados.size} selecionada(s)</span>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={dispensarSelecionados} title={tr('Não precisa de resposta')}>
                  <CheckSquare className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={excluirSelecionados} title={tr('Excluir')}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={sairMultipla} title={tr('Cancelar')}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
          <ScrollArea className="flex-1 w-full max-w-full overflow-hidden">
            <div className="w-full sm:w-[360px] max-w-full overflow-hidden">
              {buscaTelefoneGlobal && (buscandoTelefone || busca.trim() !== buscaDebounced.trim()) ? (
                <div role="status" className="p-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Pesquisando…
                </div>
              ) : buscaTelefoneGlobal && erroBuscaTelefone ? (
                <div role="alert" className="p-6 text-center text-xs text-muted-foreground space-y-2">
                  <p>Não foi possível concluir a pesquisa.</p>
                  <Button variant="outline" size="sm" onClick={() => void fetchContatos()}>Tentar novamente</Button>
                </div>
              ) : erroLista && contatosFiltrados.length === 0 ? (
                <div role="alert" className="p-6 text-center text-xs text-muted-foreground space-y-2">
                  <p>Não foi possível carregar as conversas.</p>
                  <Button variant="outline" size="sm" onClick={() => void fetchContatos()}>Tentar novamente</Button>
                </div>
              ) : contatosFiltrados.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                {tr(buscaTelefoneGlobal ? 'Nenhuma conversa encontrada.' : 'Nenhuma conversa.')}
              </div>
            ) : contatosFiltrados.map(c => {
              const inst = instancias.find(i => i.id === c.instancia_id);
              const ativo = contatoAtivo?.id === c.id;
              const etIds = contatoEtiquetas[c.id] || [];
              // Atendente é exclusivo: exibe no máximo um chip de atendente
              const etsTodas = etiquetas.filter(e => etIds.includes(e.id));
              let atendenteJaExibido = false;
              const ets = etsTodas.filter(e => {
                if (!/^atendente:/i.test(String(e.nome || '').trim())) return true;
                if (atendenteJaExibido) return false;
                atendenteJaExibido = true;
                return true;
              });
              const sel = selecionados.has(c.id);
              const jan = computeJanela(c.ultima_msg_entrada_em);
              const esp = computeEspera(c.ultima_msg_entrada_em, c.ultima_mensagem_em, c.sla_dispensado_em);
              const urgente = currentFolderId === null && janelaUrgente(c, nowTick);
              const respostaDispensada = !!c.sla_dispensado_em && !!c.ultima_msg_entrada_em
                && new Date(c.sla_dispensado_em).getTime() >= new Date(c.ultima_msg_entrada_em).getTime();
              return (
                <MetaConversaContextMenu
                  key={c.id}
                  contatoId={c.id}
                  etiquetas={etiquetasMenu}
                  etiquetasGerenciar={etiquetas}
                  contatoEtiquetaIds={etIds}
                  etiquetasBloqueadas={etiquetasBloqueadas[c.id] ?? new Set()}
                  fixado={c.fixado}
                    folderId={c.folder_id ?? null}
                   canManageFolder={podeAdministrarCaixaAtual && (c.folder_id ?? null) === currentFolderId}
                  podeExcluir={isAdmin && !c.ultima_msg_entrada_em}
                  mostrarQualificacao={qualificacaoAtivaNaCaixa}
                  mostrarDispensaResposta={alertaEsperaAtivoNaCaixa}
                  respostaDispensada={respostaDispensada}
                  onMarcarNaoLida={() => handleMarcarNaoLida(c.id)}
                  onQualificar={() => {
                    setQualifContatoAlvo(c);
                    setQualifDialogOpen(true);
                  }}
                  onDispensarResposta={(dispensar) => void handleDispensarResposta(c.id, dispensar)}
                   onMarcarNaoCliente={() => void handleMarcarNaoCliente(c)}
                  onExcluirConversa={handleExcluirConversa}
                  onEtiquetaToggle={handleEtiquetaToggle}
                  onEtiquetasChange={fetchEtiquetas}
                  onFixarToggle={handleFixar}
                >
                  <button
                    data-testid={`meta-conversa-${c.id}`}
                    onClick={() => {
                      if (selMultipla) { toggleSel(c.id); return; }
                      if (buscaTelefoneGlobal) {
                        escolhaManualFolderRef.current = true;
                        setCurrentFolderId(c.folder_id ?? null);
                      }
                      setContatoAtivo(c);
                    }}
                    onDoubleClick={() => { if (!selMultipla) { setSelMultipla(true); toggleSel(c.id); } }}
                    title={alertaEsperaAtivoNaCaixa && esp.nivel !== 'ok' ? `Cliente aguardando resposta há ${esp.min}min` : undefined}
                    className={cn(
                      'relative block w-full max-w-full min-h-[76px] text-left px-3 py-3 pr-14 border-b hover:bg-accent/50 transition overflow-hidden',
                      ativo && 'bg-accent',
                      sel && 'bg-primary/15',
                      c.nao_lido > 0 && !ativo && 'bg-emerald-500/5',
                      qualificacaoAtivaNaCaixa && !(qualifPorContato[c.id]?.length) && !!c.ultima_msg_entrada_em && !ativo && 'borda-nao-qualificada',
                      urgente && !ativo && 'border-l-4 border-l-red-500 bg-red-500/10',
                      alertaEsperaAtivoNaCaixa && !ativo && esp.nivel === 'alerta' && 'pisca-sla-amarelo',
                      alertaEsperaAtivoNaCaixa && !ativo && esp.nivel === 'critico' && 'pisca-sla-vermelho',
                    )}>

                    <div className="min-w-0 space-y-1">
                      <span className={cn(
                        'text-sm truncate flex items-center gap-1',
                        c.nao_lido > 0 && !ativo ? 'font-bold text-foreground' : 'font-medium',
                      )}>
                        {selMultipla && (sel ? <CheckSquare className="h-3.5 w-3.5 text-primary shrink-0" /> : <Square className="h-3.5 w-3.5 text-muted-foreground shrink-0" />)}
                        {c.fixado && <Pin className="h-3 w-3 text-amber-500 shrink-0" />}
                        {urgente && (
                          <Badge variant="destructive" className="text-[9px] py-0 h-4 px-1 shrink-0 animate-pulse">⏰ JANELA FECHA EM {Math.max(1, Math.ceil(jan.msRestante / 60_000))}MIN</Badge>
                        )}
                        {c.prioridade_pagamento_em && (
                          /novo[\s_]*mundo/i.test(String((c as any).credor || ''))
                            ? <Badge className="text-[9px] py-0 h-4 px-1 shrink-0 bg-amber-500 hover:bg-amber-500 text-white animate-pulse">🔥 QUER PAGAR • NOVO MUNDO</Badge>
                            : <Badge className="text-[9px] py-0 h-4 px-1 shrink-0 bg-orange-600 hover:bg-orange-600 text-white">🔥 QUER PAGAR</Badge>
                        )}
                        <span className="truncate">{nomeExibido(c) || (c.telefone ? formatTelefone(c.telefone) : (c.whatsapp_username ? `@${c.whatsapp_username}` : 'Sem telefone'))}</span>
                        {!c.telefone && c.bsuid && <Badge variant="outline" className="text-[9px] py-0 h-3.5 px-1 shrink-0">BSUID</Badge>}
                        {contatosNaoCliente.has(c.id) && (
                          <Badge variant="destructive" className="text-[9px] py-0 h-4 px-1.5 shrink-0">Não é o cliente</Badge>
                        )}
                      </span>
                      <span className={cn(
                        'block text-xs truncate',
                        c.nao_lido > 0 && !ativo ? 'text-foreground font-medium' : 'text-muted-foreground',
                      )}>{c.ultima_mensagem || '—'}</span>
                    </div>
                    <div className="absolute right-3 top-3 bottom-3 w-9 shrink-0 flex flex-col items-end justify-between pointer-events-none">
                      <span className={cn(
                        'text-[10px] whitespace-nowrap',
                        c.nao_lido > 0 && !ativo ? 'text-emerald-600 font-semibold' : 'text-muted-foreground',
                      )}>{formatContatoTime(c.ultima_mensagem_em)}</span>
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full ring-2 ring-background',
                          jan.status === 'aberta' && 'bg-emerald-500',
                          jan.status === 'alerta' && 'bg-amber-500 animate-pulse',
                          jan.status === 'fechada' && 'bg-red-500',
                        )}
                        title={
                          jan.status === 'aberta' ? 'Janela 24h aberta'
                            : jan.status === 'alerta' ? 'Janela fecha em menos de 1h'
                            : 'Janela fechada — só template UTILITY'
                        }
                      />
                      {c.nao_lido > 0 && !ativo && (
                        <span
                          className="inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-emerald-500 text-[11px] font-bold leading-none text-white shadow-md ring-2 ring-background"
                          aria-label={`${c.nao_lido} mensagem${c.nao_lido > 1 ? 's' : ''} não lida${c.nao_lido > 1 ? 's' : ''}`}
                        >
                          {c.nao_lido > 99 ? '99+' : c.nao_lido}
                        </span>
                      )}
                    </div>
                    {ets.length > 0 && (
                      <div className="flex gap-1 flex-wrap mt-0.5">
                        {ets.map(et => (
                          <span key={et.id} className="text-[9px] px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: et.cor }}>{et.nome}</span>
                        ))}
                      </div>
                    )}
                    <div className="text-[10px] text-emerald-500/80 truncate flex items-center gap-1">
                      <span className="truncate">
                        {inst?.nome || ''}
                        {inst?.display_phone ? ` · ${formatTelefone(inst.display_phone)}` : ''}
                      </span>
                      {(inst as any)?.provider === 'uazapi' && (
                        <Badge variant="secondary" className="text-[8px] py-0 h-3.5 px-1 shrink-0">Não oficial</Badge>
                      )}
                    </div>
                    {buscaTelefoneGlobal && (
                      <div className="text-[10px] text-muted-foreground truncate">
                        {c.folder_id ? (folders.find(f => f.id === c.folder_id)?.nome || 'Caixa autorizada') : 'PADRÃO'}
                        {' · '}{formatTelefone(c.telefone)}
                      </div>
                    )}
                  </button>
                </MetaConversaContextMenu>
              );
            })}
            {contatos.length >= limiteContatos && (buscaTelefoneGlobal || !(modoMeusClientes || filtroEtiqueta.size > 0) || !taggedPageRef.current.exhausted) && (
              <div className="p-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  disabled={carregandoMais}
                  onClick={() => setLimiteContatos((n) => n + PAGE_CONTATOS)}
                >
                  {carregandoMais ? 'Carregando...' : 'Carregar mais conversas'}
                </Button>
                <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
                  {!buscaTelefoneGlobal && !(modoMeusClientes || filtroEtiqueta.size > 0) && totalContatos != null && totalContatos >= contatos.length
                    ? `${contatos.length} de ${totalContatos > 1000 ? 'cerca de ' : ''}${totalContatos.toLocaleString('pt-BR')} conversas carregadas`
                    : `${contatos.length} conversas carregadas`}
                </p>
              </div>
            )}
            </div>

          </ScrollArea>
        </div>

        {/* Painel da conversa */}
        <div className={cn(
            'flex-1 flex-col bg-background min-w-0',
            contatoAtivo ? 'flex' : 'hidden sm:flex',
          )}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault(); setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) solicitarConfirmacaoArquivo(f);
          }}>
          {!contatoAtivo ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
              Selecione uma conversa para começar
            </div>
          ) : (
            <>
              <div className="p-2 sm:p-3 border-b flex flex-wrap items-start justify-between gap-2 bg-card">
                <div className="min-w-0 flex-1 flex items-start gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 shrink-0 sm:hidden -ml-1"
                    onClick={() => setContatoAtivo(null)}
                    title={tr('Voltar para conversas')}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <div className="min-w-0">
                  <div className="text-sm font-semibold truncate flex items-center gap-2">
                    {nomeExibido(contatoAtivo) || (contatoAtivo.telefone ? formatTelefone(contatoAtivo.telefone) : (contatoAtivo.whatsapp_username ? `@${contatoAtivo.whatsapp_username}` : 'Contato sem telefone'))}
                    {contatoAtivo.whatsapp_username && (
                      <Badge variant="secondary" className="text-[10px] py-0 h-4">@{contatoAtivo.whatsapp_username}</Badge>
                    )}
                    {!contatoAtivo.telefone && contatoAtivo.bsuid && (
                      <Badge variant="outline" className="text-[10px] py-0 h-4" title={contatoAtivo.bsuid}>BSUID</Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground truncate flex items-center gap-1">
                    {contatoAtivo.telefone ? formatTelefone(contatoAtivo.telefone) : (contatoAtivo.bsuid || '—')}
                    {contatoAtivo.telefone && (
                      <CopyButton value={telefoneSemDDI(contatoAtivo.telefone)} label="Telefone" />
                    )}
                    {cpfDoContato && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-foreground/80">CPF {formatDoc(cpfDoContato)}</span>
                        <CopyButton value={cpfDoContato} label="CPF" />
                      </>
                    )}
                    <span>· via {instAtiva?.nome || instAtiva?.display_phone || 'Meta'}</span>
                    <span>·</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 hover:bg-accent"
                          title={tr('Credor desta conversa (clique para alterar)')}
                        >
                          {(() => {
                            const marca = getCredorMarca(contatoAtivo.credor);
                            if (!marca) return <span className="text-muted-foreground">Credor: definir</span>;
                            return (
                              <>
                                <img src={marca.logo} alt="" className="h-7 w-7 rounded object-contain" />
                                <span className="text-sm font-semibold text-foreground/90">{marca.nome}</span>
                              </>
                            );
                          })()}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-52 p-1" align="start">
                        <div className="px-2 py-1 text-[11px] uppercase text-muted-foreground">Credor</div>
                        {CREDOR_MARCAS_LISTA.map((m) => (
                          <button
                            key={m.slug}
                            type="button"
                            className="w-full flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent"
                            onClick={() => definirCredorContato(contatoAtivo.id, m.slug)}
                          >
                            <img src={m.logo} alt="" className="h-5 w-5 rounded object-contain" />
                            {m.nome}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="w-full text-left rounded px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent"
                          onClick={() => definirCredorContato(contatoAtivo.id, null)}
                        >
                          Não informar
                        </button>
                      </PopoverContent>
                    </Popover>
                  </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 sm:shrink-0">
                  {contatoAtivo.telefone && <Ligar3c key={contatoAtivo.id} telefone={contatoAtivo.telefone} origem="inbox" contatoId={contatoAtivo.id} />}
                  <ConfigurarTelefonia3c />
                  {equipeAmaral && (() => {
                    const marcado = (qualifPorContato[contatoAtivo.id] ?? []).includes(acordoQualificacaoId);
                    return <Button size="sm" variant={marcado ? 'default' : 'outline'} className="h-8"
                      aria-pressed={marcado} disabled={marcarAcordoAmaral.isPending}
                      title={marcado ? 'Desmarcar acordo fechado' : 'Registrar no CPC-A, sem criar acordo financeiro'}
                      onClick={() => {
                        if (marcado && !window.confirm('Remover a marcação de acordo fechado desta conversa?')) return;
                        marcarAcordoAmaral.mutate({ contatoId: contatoAtivo.id, marcado: !marcado });
                      }}>
                      {marcarAcordoAmaral.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Handshake className="h-3.5 w-3.5 mr-1" />}
                      {marcado ? 'Acordo fechado' : 'Marcar acordo'}
                    </Button>;
                  })()}
                  {ehCaixaUsa && (
                    <Button variant={traducaoVisivel ? 'default' : 'outline'} size="sm" className="h-8" onClick={alternarTraducao} disabled={traduzindoConversa}>
                      {traduzindoConversa ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Languages className="h-3.5 w-3.5 mr-1" />}
                      {traducaoVisivel ? 'Ocultar tradução' : 'Traduzir conversa'}
                    </Button>
                  )}
                  {ehCaixaUsa && (
                    <PromptSiteLovableButton telefone={contatoAtivo.telefone || ''} nomeContato={contatoAtivo.nome || ''} />
                  )}
                  {contatoAtivo.folder_id == null && (
                    <MetaConversationCost
                      contatoId={contatoAtivo.id}
                      refreshKey={mensagens.map((m) => `${m.id}:${m.status_envio || ''}`).join('|')}
                    />
                  )}
                  {qualificacaoAtivaNaCaixa && (
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7 p-0"
                      onClick={() => {
                        setQualifContatoAlvo(contatoAtivo);
                        setQualifDialogOpen(true);
                      }}
                      title={tr('Qualificar esta conversa')}
                      aria-label={tr('Qualificar esta conversa')}
                    >
                      {(() => {
                        const sel = (qualifPorContato[contatoAtivo.id] ?? [])
                          .map(id => qualificacoes.find(x => x.id === id))
                          .filter(Boolean) as MetaQualificacao[];
                        const qs = sel.filter(q => !q.parent_id);
                        const primeiraCor = qs.length > 0 ? qs[0].cor : undefined;
                        return (
                          <span className="relative inline-flex items-center justify-center">
                            <Tag
                              className="h-3.5 w-3.5"
                              color={primeiraCor ?? 'hsl(var(--muted-foreground))'}
                            />
                            {qs.length > 1 && (
                              <span className="absolute -top-0.5 -right-0.5 flex h-1.5 w-1.5 rounded-full bg-primary" />
                            )}
                          </span>
                        );
                      })()}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0"
                    onClick={() => setModeloMsgOpen(true)}
                    title={tr('Gerar mensagem de negociação (Modelo Mensagem)')}
                    aria-label={tr('Modelo de mensagem')}
                  >
                    <FileText className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0"
                    onClick={() => setConsultaUmeOpen(true)}
                    title={tr('Consultar UME (calculadora de desconto)')}
                    aria-label={tr('Consultar UME')}
                  >
                    <Calculator className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0"
                    onClick={() => setGerarAcordoUmeOpen(true)}
                    title={tr('Gerar acordo na UME')}
                    aria-label={tr('Gerar acordo UME')}
                  >
                    <Handshake className="h-3.5 w-3.5" />
                  </Button>
                   <Button
                     size="sm"
                     variant="outline"
                     className="h-7 w-7 p-0"
                     onClick={() => setLancarAcordoOpen(true)}
                     title={tr('Lançar acordo desta negociação')}
                     aria-label={tr('Lançar acordo desta negociação')}
                   >
                     <Plus className="h-3.5 w-3.5" />
                   </Button>

                  {contatoAtivo.telefone && (() => {
                    const instId = (contatoAtivo as any).instancia_id ?? instAtiva?.id ?? '';
                    const perm = instId ? permissaoDe(instId, contatoAtivo.telefone) : 'none';
                    const autorizado = perm === 'accepted';
                    const ocupado = estadoChamada !== 'idle';
                    const vozOn = instId ? chamadasHabilitadas(instId) : false;
                    return (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 w-7 p-0"
                          disabled={!instId || ocupado || !vozOn}
                          onClick={() => {
                            const alvo = {
                              contato_id: contatoAtivo.id,
                              instancia_id: instId,
                              telefone: contatoAtivo.telefone!,
                              nome: nomeExibido(contatoAtivo),
                            };
                            void ligarOuPedirPermissao(alvo);

                          }}
                          title={
                            !vozOn
                              ? 'Chamadas de voz desligadas neste número — ative em API Oficial Meta → card da instância → "Chamadas"'
                              : ocupado
                                ? 'Já existe uma chamada em andamento'
                                : autorizado
                                  ? 'Ligar para o cliente pelo WhatsApp'
                                  : perm === 'pending'
                                    ? 'Pedido de permissão enviado — reenviar'
                                    : 'Pedir permissão do cliente para ligar'
                          }
                          aria-label={tr('Ligar para o cliente')}
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    );
                  })()}

                  {contatoAtivo?.telefone && (
                    <Button
                      size="sm"
                      variant={chamadasBloqueadas ? 'destructive' : 'outline'}
                      className="h-7 w-7 p-0"
                      onClick={() => void alternarBloqueioChamadas()}
                      title={chamadasBloqueadas ? 'Desbloquear chamadas deste cliente' : 'Bloquear chamadas deste cliente'}
                      aria-label={chamadasBloqueadas ? 'Desbloquear chamadas' : 'Bloquear chamadas'}
                    >
                      <PhoneOff className="h-3.5 w-3.5" />
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0"
                    onClick={() => setAgendarRetornoOpen(true)}
                    title={tr('Agendar retorno para este cliente')}
                    aria-label={tr('Agendar retorno')}
                  >
                    <Clock className="h-3.5 w-3.5" />
                  </Button>

                  {alertaEsperaAtivoNaCaixa && (() => {
                    const dispensado = !!contatoAtivo.sla_dispensado_em && !!contatoAtivo.ultima_msg_entrada_em
                      && new Date(contatoAtivo.sla_dispensado_em).getTime() >= new Date(contatoAtivo.ultima_msg_entrada_em).getTime();
                    return (
                      <Button
                        size="icon"
                        variant={dispensado ? 'secondary' : 'outline'}
                        className="h-7 w-7 p-0"
                        onClick={() => handleDispensarResposta(contatoAtivo.id, !dispensado)}
                        title={dispensado ? 'Remover dispensa de resposta' : 'Não precisa de resposta (remove o alerta de tempo)'}
                        aria-label={dispensado ? 'Remover dispensa de resposta' : 'Não precisa de resposta'}
                      >
                        {dispensado ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                      </Button>
                    );
                  })()}

                  {(() => {
                    const restante = janelaInfo.expiraEm
                      ? formatDistanceToNowStrict(new Date(janelaInfo.expiraEm), { locale: ptBR })
                      : null;
                    const cfg = janelaInfo.status === 'aberta'
                      ? {
                          cls: 'border-emerald-500/40 text-emerald-500',
                          icon: <Clock className="h-3.5 w-3.5" />,
                          label: `Janela 24h aberta${restante ? ` · fecha em ${restante}` : ''}`,
                        }
                      : janelaInfo.status === 'alerta'
                        ? {
                            cls: 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400 animate-pulse',
                            icon: <AlertCircle className="h-3.5 w-3.5" />,
                            label: `Janela fecha em ${restante ?? 'menos de 1h'}`,
                          }
                        : {
                            cls: 'border-red-500/60 bg-red-500/10 text-red-600 dark:text-red-400',
                            icon: <AlertCircle className="h-3.5 w-3.5" />,
                            label: 'Janela fechada · envio livre bloqueado',
                          };
                    return (
                      <TooltipProvider delayDuration={150}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              className={cn(
                                'inline-flex h-7 w-7 items-center justify-center rounded-md border cursor-default',
                                cfg.cls,
                              )}
                              aria-label={cfg.label}
                            >
                              {cfg.icon}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">{cfg.label}</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    );
                  })()}

                </div>
              </div>

              <MetaInstanceHealthBanner instancia={instAtiva} />
              {instAtiva && <MetaPoolReactivation key={instAtiva.id} instancia={instAtiva} userId={user?.id} isAdmin={isAdmin} parceiroMeta={parceiroMeta}
                onUpdated={updated => setInstancias(prev => prev.map(i => i.id === updated?.id ? { ...i, ...updated } : i))} />}



              <div ref={chatContainerRef} className={cn('flex-1 overflow-y-auto p-3 relative', dragOver && 'bg-primary/10')}>
                {temMaisAnteriores && !carregandoMsgs && !erroMensagens && (
                  <div className="flex justify-center py-2">
                    <Button variant="ghost" size="sm" disabled={carregandoAnteriores} onClick={() => fetchMensagens(contatoAtivo, true)}>
                      Carregar mensagens anteriores
                    </Button>
                  </div>
                )}
                {erroMensagens && (
                  <div role="alert" className="flex items-center justify-center gap-2 py-2 text-sm text-destructive">
                    Não foi possível carregar as mensagens.
                    <Button variant="outline" size="sm" onClick={() => fetchMensagens(contatoAtivo, mensagensRetryLoadMoreRef.current)}>
                      Tentar carregar mensagens novamente
                    </Button>
                  </div>
                )}
                {carregandoAnteriores && (
                  <div className="flex justify-center py-2"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
                )}
                {carregandoMsgs ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                ) : (
                  <div className="space-y-2">
                    {(() => {
                      // Regra "não entregue": saída, status_envio='enviada' e > 15 min sem callback delivered/read/failed.
                      const NAO_ENTREGUE_MIN = 15;
                      const agora = Date.now();
                      const flagsNaoEntregue = mensagens.map(mm =>
                        mm.direcao === 'saida'
                        && (mm.status_envio === 'enviada' || mm.status_envio == null)
                        && !!mm.wa_message_id
                        && (agora - new Date(mm.timestamp_msg).getTime()) > NAO_ENTREGUE_MIN * 60 * 1000
                      );
                      // Índice da última mensagem "não entregue" de cada dia (para exibir o aviso inline apenas uma vez por dia).
                      const ultimaPorDia = new Map<string, number>();
                      mensagens.forEach((mm, i) => {
                        if (!flagsNaoEntregue[i]) return;
                        const dia = new Date(mm.timestamp_msg).toLocaleDateString('pt-BR');
                        ultimaPorDia.set(dia, i);
                      });
                      const idxsAviso = new Set(ultimaPorDia.values());
                      return mensagens.map((m, idx) => {
                        const prev = idx > 0 ? mensagens[idx - 1] : null;
                        const dStr = new Date(m.timestamp_msg).toLocaleDateString('pt-BR');
                        const prevStr = prev ? new Date(prev.timestamp_msg).toLocaleDateString('pt-BR') : null;
                        const sep = !prev || dStr !== prevStr;
                        const naoEntregue = flagsNaoEntregue[idx];
                        const mostraAviso = idxsAviso.has(idx);
                        return (
                          <div key={m.id}>
                            {sep && (
                              <div className="flex justify-center my-3">
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{dStr}</span>
                              </div>
                            )}
                            <div onDoubleClick={() => setRespondendo(m)} title={tr('Duplo clique para responder')}>
                              <ChatMessage
                                msg={{
                                  id: m.id, conteudo: m.conteudo, direcao: m.direcao,
                                  timestamp_msg: m.timestamp_msg, tipo_conteudo: m.tipo_conteudo,
                                  media_url: m.media_url, whatsapp_msg_id: m.wa_message_id,
                                  status_envio: m.status_envio,
                                   erro: m.erro,
                                  conteudo_citado: m.conteudo_citado,
                                  contatos_payload: (m as any).contatos_payload ?? null,
                                  template_botoes: (m as any).template_botoes ?? null,
                                  transcricao: (m as any).transcricao ?? null,
                                } as any}
                                formatMsgTime={formatMsgTime}
                                possivelmenteNaoEntregue={naoEntregue}
                              />
                              {traducaoVisivel && traducoesMsg[m.id] && (
                                <div className={`flex ${m.direcao === 'saida' ? 'justify-end' : 'justify-start'} px-2 -mt-1 mb-1`}>
                                  <p className="max-w-[75%] text-[11.5px] italic leading-snug text-muted-foreground border-l-2 border-primary/40 pl-2 whitespace-pre-wrap">🇧🇷 {traducoesMsg[m.id]}</p>
                                </div>
                              )}
                              {mostraAviso && (
                                <div className="w-full flex justify-center mt-1 mb-1 px-2">
                                  <p className="text-[10.5px] leading-snug text-amber-600 dark:text-amber-400 max-w-[85%] text-center">
                                    ⚠️ Esta mensagem pode não ter sido entregue ao WhatsApp do cliente.
                                    Isso costuma acontecer quando o aparelho está offline há muito tempo
                                    ou o cliente ainda não abriu a conversa iniciada pela empresa.
                                  </p>
                                </div>
                              )}
                              {m.direcao === 'entrada' && String(m.conteudo || '').startsWith('A Meta reteve o texto') && (
                                <div className="w-full flex flex-col items-center gap-1 mt-1 mb-1 px-2">
                                  <p className="text-[10.5px] leading-snug text-muted-foreground max-w-[85%] text-center">
                                    Leia no celular deste número ou peça ao cliente para reenviar pelo celular.
                                  </p>
                                  {janelaInfo.aberta && (
                                    <button type="button" className="text-[11px] px-2 py-0.5 rounded-full border border-border bg-background hover:bg-muted text-foreground"
                                      onClick={() => setPendingTranscricao('Olá! Sua última mensagem não chegou completa para nós. Poderia reenviá-la pelo WhatsApp do seu celular, por favor?')}>
                                      Pedir reenvio ao cliente
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      });
                    })()}
                    <div ref={messagesEndRef} />
                  </div>
                )}
                {dragOver && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="bg-primary/20 border-2 border-dashed border-primary rounded-lg px-6 py-4 text-sm font-medium">
                      Solte para enviar
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t bg-card relative">
                {janelaInfo.status === 'fechada' && (
                  <div className="m-3 text-xs bg-red-500/10 border-2 border-red-500/40 rounded p-3 text-red-700 dark:text-red-400 space-y-1">
                    <div className="flex items-center gap-2 font-semibold">
                      <AlertCircle className="h-4 w-4" />
                      Janela de 24h encerrada — envio livre bloqueado
                    </div>
                    <p>
                      Enviar texto livre agora reclassifica a conversa como <strong>MARKETING (~R$ 0,35/msg)</strong>.
                      Para reabrir, envie um <strong>template UTILITY aprovado</strong> em <strong>Envio Meta</strong> ou
                      aguarde o cliente responder.
                    </p>
                  </div>
                )}
                {janelaInfo.status === 'alerta' && (
                  <div className="m-3 text-xs bg-amber-500/10 border border-amber-500/40 rounded p-2 text-amber-700 dark:text-amber-400 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>
                      <strong>Atenção:</strong> a janela de 24h fecha em <strong>{formatDistanceToNowStrict(new Date(janelaInfo.expiraEm!), { locale: ptBR })}</strong>.
                      Após isso, só será possível reabrir via template UTILITY.
                    </span>
                  </div>
                )}
                {respondendo && (
                  <div className="px-3 pt-2 flex items-center gap-2">
                    <div className="flex-1 flex gap-2 rounded-md bg-muted/60 border-l-4 border-primary px-3 py-2 overflow-hidden">
                      <Reply className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium text-primary leading-tight">
                          Respondendo a {respondendo.direcao === 'saida' ? 'você' : 'esta mensagem'}
                        </p>
                        <p className="text-xs text-muted-foreground truncate leading-tight">{respondendo.conteudo || 'Mídia'}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => setRespondendo(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                {(audioRec.gravando || audioRec.transcrevendo) ? (
                  <div className="p-3 flex items-center gap-2">
                    <Button variant="ghost" size="icon"
                      onClick={audioRec.cancelarGravacao}
                      disabled={audioRec.enviandoAudio || audioRec.transcrevendo}>
                      <X className="h-4 w-4 text-destructive" />
                    </Button>
                    <div className="flex-1 flex items-center gap-2">
                      {audioRec.transcrevendo ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span className="text-sm text-primary font-medium">Transcrevendo áudio...</span>
                        </>
                      ) : (
                        <>
                          <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
                          <span className="text-sm text-destructive font-medium">
                            {modoGravacao === 'transcrito' ? 'Gravando para transcrever' : 'Gravando áudio'} {audioRec.formatTempo(audioRec.tempoGravacao)}
                          </span>
                        </>
                      )}
                    </div>
                    <Button size="icon" onClick={finalizarGravacao}
                      disabled={audioRec.enviandoAudio || audioRec.transcrevendo}>
                      {audioRec.enviandoAudio ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                ) : janelaInfo.status === 'fechada' ? (
                  <div className="p-3">
                    <button
                      type="button"
                      onClick={() => setReabrirTemplateOpen(true)}
                      className="w-full flex items-center gap-3 rounded-md border-2 border-dashed border-red-500/40 bg-red-500/5 hover:bg-red-500/10 transition-colors px-4 py-3 text-left"
                    >
                      <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                          Janela 24h fechada — clique para reabrir com template UTILITY
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Apenas templates <strong>UTILITY aprovados</strong> são permitidos aqui. MARKETING é bloqueado.
                        </p>
                      </div>
                      <Send className="h-4 w-4 text-primary shrink-0" />
                    </button>
                  </div>
                ) : (
                  <div>
                    {pendenciasPagamento[contatoAtivo.id] && <div role="status" className="mx-3 mt-2 flex flex-wrap items-center gap-2 rounded border border-amber-400 p-2 text-xs">
                      <span>Envio incompleto: {pendenciasPagamento[contatoAtivo.id].partes.length === 1 ? 'PIX pendente.' : 'mensagem e PIX pendentes.'} As partes já enviadas não serão repetidas.</span>
                      <Button size="sm" variant="outline" disabled={enviando} onClick={() => void enviar(pendenciasPagamento[contatoAtivo.id].raw)}>Enviar parte pendente</Button>
                      <Button size="sm" variant="ghost" disabled={enviando} onClick={() => setPendenciasPagamento(prev => { const proximo = { ...prev }; delete proximo[contatoAtivo.id]; return proximo; })}>Descartar pendência</Button>
                    </div>}
                  <div className="p-3 flex gap-2 items-end">
                    <input ref={fileInputRef} type="file" className="hidden"
                      accept={`image/*,audio/*,video/*,${DOCUMENT_ACCEPT}`}
                      onChange={(e) => {
                        const f = e.target.files?.[0]; e.target.value = '';
                        if (f) solicitarConfirmacaoArquivo(f);
                      }} />
                    <Button variant="ghost" size="icon" className="shrink-0"
                      disabled={!janelaInfo.aberta || enviando || enviandoArquivo}
                      onClick={() => setMsgRapidasOpen(true)}
                      title={tr('Respostas rápidas')}
                      aria-label={tr('Respostas rápidas')}>
                      <Zap className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="shrink-0"
                      disabled={!janelaInfo.aberta || enviando || enviandoArquivo}
                      onClick={() => fileInputRef.current?.click()}>
                      {enviandoArquivo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="shrink-0"
                          disabled={!janelaInfo.aberta || enviando || enviandoArquivo}
                          title={tr('Gravar áudio')}>
                          <Mic className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" side="top" className="w-56">
                        <DropdownMenuItem onClick={() => iniciarGravacaoModo('audio')}>
                          <AudioLines className="h-4 w-4 mr-2" />
                          Enviar áudio
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => iniciarGravacaoModo('transcrito')}>
                          <FileText className="h-4 w-4 mr-2" />
                          Enviar áudio transcrito
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <MetaComposer
                      ref={composerRef}
                      disabled={!janelaInfo.aberta}
                      enviando={enviando}
                      placeholder={janelaInfo.aberta ? tr('Digite uma mensagem...') : '🔒 Janela 24h fechada — envie template UTILITY para reabrir'}
                      onSend={(t) => enviar(t)}
                      onPaste={onPaste}
                      onEscape={() => respondendo && setRespondendo(null)}
                      initialText={pendingTranscricao}
                      onInitialTextConsumed={() => setPendingTranscricao('')}
                      mensagensRapidas={msgRapidas}
                      conversationKey={contatoAtivo.id}
                      traducaoAtiva={ehCaixaUsa}
                    />
                  </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      </div>

      <MetaEtiquetasDialog open={etiquetasOpen} onOpenChange={setEtiquetasOpen} etiquetas={etiquetas} onChange={fetchEtiquetas} isAdmin={isAdmin} folderId={currentFolderId} canManageFolder={podeAdministrarCaixaAtual} />
      <MetaEtiquetasDialog open={etiquetasConfigOpen} onOpenChange={setEtiquetasConfigOpen} etiquetas={etiquetas} onChange={fetchEtiquetas} isAdmin={isAdmin} modoConfig folderId={currentFolderId} canManageFolder={podeAdministrarCaixaAtual} />
      <MetaMensagensRapidasDialog open={msgRapidasOpen} onOpenChange={setMsgRapidasOpen} onChange={fetchMsgRapidas} />
      {user && (
        <MetaFoldersDialog
          open={foldersDialogOpen}
          onOpenChange={setFoldersDialogOpen}
          currentUserId={user.id}
          onChanged={() => { void fetchFolders(); }}
        />
      )}
      <MetaFolderAcessoDialog
        open={!!acessoFolder}
        onOpenChange={(v) => { if (!v) setAcessoFolder(null); }}
        folderId={acessoFolder?.id ?? null}
        folderNome={acessoFolder?.nome ?? 'Padrão'}
        onChanged={() => { void fetchFolders(); }}
      />
      <AcordoUmeApiDialog
        open={gerarAcordoUmeOpen}
        onOpenChange={setGerarAcordoUmeOpen}
        cpfInicial={cpfDoContato ?? null}
        proposta={gerarAcordoUmeOpen ? ultimaPropostaPortal(mensagens) : null}
        nomeContato={(contatoAtivo as any)?.nome ?? null}
        telefoneContato={contatoAtivo?.telefone ?? null}
        conversaId={contatoAtivo?.id ?? null}
        onEnviar={(texto) => { void enviar(texto); }}
        onEfetivado={(a) => { const id = contatoAtivo?.id; if (id) setEfetivadosPorConversa((m) => ({ ...m, [id]: a })); }}
      />
      {contatoAtivo && lancarAcordoOpen && (() => {
        const ef = efetivadosPorConversa[contatoAtivo.id];
        const prop = ef ? null : ultimaPropostaPortal(mensagens);
        return (
          <LancarAcordoDialog
            open={lancarAcordoOpen}
            onOpenChange={setLancarAcordoOpen}
            conversaId={contatoAtivo.id}
            metaOrigem={{ contatoId: contatoAtivo.id, instanciaId: contatoAtivo.instancia_id, telefone: contatoAtivo.telefone, bsuid: contatoAtivo.bsuid ?? null, contatoNome: contatoAtivo.nome ?? null }}
            dados={{
              cpf: ef?.cpf ?? prop?.cpf ?? cpfDoContato ?? '',
              nome: ef?.nome || nomeExibido(contatoAtivo) || '',
              telefone: contatoAtivo.telefone ?? '',
              total: ef?.total ?? prop?.total ?? null,
              parcelas: ef?.parcelas ?? prop?.parcelas ?? null,
              primeiroVencimento: ef?.primeiroVencimento ?? prop?.primeiroVencimento ?? null,
              observacao: ef?.observacao,
              credor: prop?.credor ?? null,
            }}
            onTelaCompleta={(prefill) => { setLancarAcordoOpen(false); navigate('/acordos/novo', { state: { prefill, metaOrigem: {
              contatoId: contatoAtivo.id, instanciaId: contatoAtivo.instancia_id, telefone: contatoAtivo.telefone,
              bsuid: contatoAtivo.bsuid, clienteNome: nomeExibido(contatoAtivo),
            } } }); }}
          />
        );
      })()}

      <MetaIAConfigDialog open={iaConfigOpen} onOpenChange={setIaConfigOpen} />
      <ModeloMensagemDialog open={modeloMsgOpen} onOpenChange={setModeloMsgOpen} credor={contatoAtivo?.credor ?? null} />
      <ConsultaUmeDialog
        open={consultaUmeOpen}
        onOpenChange={setConsultaUmeOpen}
        cpfInicial={cpfDoContato ?? null}
        conversaId={contatoAtivo?.id ?? null}
        onEnviar={(texto) => { void enviar(texto); }}
        folderId={currentFolderId}
        podeDefinirTeto={currentFolderId === null ? isAdmin : podeAdministrarCaixaAtual}
      />
      {contatoAtivo && (
        <AgendarRetornoDialog
          open={agendarRetornoOpen}
          onOpenChange={setAgendarRetornoOpen}
          metaContatoId={contatoAtivo.id}
          clienteNome={nomeExibido(contatoAtivo) || (contatoAtivo.telefone ? formatTelefone(contatoAtivo.telefone) : 'Contato')}
          clienteTelefone={contatoAtivo.telefone || ''}
          clienteCpf={cpfDoContato}
        />
      )}

      <MetaNumerosConectadosDialog
        open={!!numerosFolder}
        onOpenChange={(v) => { if (!v) setNumerosFolder(null); }}
        folderId={numerosFolder?.id ?? null}
        folderNome={numerosFolder?.nome ?? 'Padrão'}
      />
      <MetaFolderConfigDialog
        open={!!configFolder}
        onOpenChange={(v) => { if (!v) setConfigFolder(null); }}
        folderId={configFolder?.id ?? null}
        folderNome={configFolder?.nome ?? 'Padrão'}
        qualificacaoAtiva={qualifCaixas[configFolder?.id ?? CAIXA_PADRAO_ID] ?? true}
        alertaEsperaAtivo={alertaEsperaCaixas[configFolder?.id ?? CAIXA_PADRAO_ID] ?? true}
        onChanged={fetchQualificacoes}
        onRenamed={(nome) => { setConfigFolder((c) => (c ? { ...c, nome } : c)); fetchFolders(); }}
      />
      <MetaQualificacaoDialog
        open={qualifDialogOpen}
        onOpenChange={(open) => {
          setQualifDialogOpen(open);
          if (!open) { setQualifContatoAlvo(null); setQualifGerenciar(false); }
        }}
        contatoId={qualifContatoAlvo?.id ?? contatoAtivo?.id ?? null}
        contatoNome={nomeExibido(qualifContatoAlvo ?? contatoAtivo) || undefined}
        atuais={qualifContatoAlvo
          ? (qualifPorContato[qualifContatoAlvo.id] ?? [])
          : contatoAtivo ? (qualifPorContato[contatoAtivo.id] ?? []) : []}
        qualificacoes={qualificacoes}
        isAdmin={isAdmin || !!usaLang}
        abrirGerenciar={qualifGerenciar}
        tr={tr}
        onQualificar={(cid, qids) => setQualifPorContato(prev => {
          const next = { ...prev };
          if (qids.length) next[cid] = qids; else delete next[cid];
          return next;
        })}
        onQualificacoesChange={fetchQualificacoes}
      />


      <MetaNovaConversaDialog
        open={novaConversaOpen}
        onOpenChange={setNovaConversaOpen}
        instancias={instanciasOficiais}
        defaultInstancia={filtroInstancia !== 'todas' ? filtroInstancia : undefined}
        atendenteNome={atendenteNome}
        folderId={currentFolderId}
        enforceInboxAccess
        onSent={() => { fetchContatos(); }}
      />
      {contatoAtivo && (
        <ReabrirComTemplateDialog
          open={reabrirTemplateOpen}
          onOpenChange={setReabrirTemplateOpen}
          instancia_id={contatoAtivo.instancia_id}
          telefone={contatoAtivo.telefone || ''}
          contato_nome={nomeExibido(contatoAtivo) || undefined}
          atendente_nome={atendenteNome}
          folder_id={contatoAtivo.folder_id}
          onSent={() => { if (contatoAtivo) fetchMensagens(contatoAtivo, false); }}
        />
      )}

      <ConfirmarEnvioArquivoDialog
        file={arquivoParaConfirmar}
        destinoLabel={
          contatoAtivo
            ? (nomeExibido(contatoAtivo) ||
               (contatoAtivo.telefone ? formatTelefone(contatoAtivo.telefone) : (contatoAtivo.bsuid || 'Contato')))
            : 'Contato'
        }
        enviando={enviandoArquivo}
        onConfirmar={(f, caption) => enviarMidia(f, caption)}
        onCancelar={() => setArquivoParaConfirmar(null)}
      />

    </AppLayout>
  );
}
