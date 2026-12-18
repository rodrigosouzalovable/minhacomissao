import { useClienteUsaLang } from '@/hooks/useClienteUsaLang';
import { cachedFetch } from "@/lib/rpcCache";
import { canAccessInvestments } from '@/lib/investmentMath';
import { ReactNode, useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { ehAcessoSomenteExtratorAmaral } from '@/lib/acessoAmaral';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSidebarPreference } from '@/hooks/useSidebarPreference';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  DollarSign,
  LogOut,
  Menu,
  X,
  Users,
  UserCog,
  User,
  UsersRound,
  RotateCcw,
  FileSpreadsheet,
  Wallet,
  MessageSquare,
  Target,
  Bot,
  Volume2,
  Flame,
  Activity,
  Download,
  BarChart3,
  AtSign,
  Bell,
  MessageSquareText,
  Send,
  CreditCard,
  Coins,
  MapPin,
  Linkedin,
  Clapperboard,
  Megaphone,
  Clock,
  Ban,
  FileKey2,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Dices,
  PresentationIcon,
  GraduationCap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PaymentReminders } from '@/components/PaymentReminders';
import { SomConversasToggle } from '@/components/SomConversasToggle';
import { RetornoAlertChecker } from '@/components/RetornoAlertChecker';
import { PontoGate } from '@/components/ponto/PontoGate';
import { InatividadeFlutuante } from '@/components/ponto/InatividadeFlutuante';
import { PontoLembreteFlutuante } from '@/components/ponto/PontoLembreteFlutuante';


import { MetaAtendenteNotifier } from '@/components/MetaAtendenteNotifier';
import { ScrollArea } from '@/components/ui/scroll-area';
import acordosIcon from '@/assets/acordos-icon.png';
import { supabase } from '@/integrations/supabase/client';
import { useVoiceCampaignSending } from '@/contexts/VoiceCampaignSendingContext';
import { useAutoSend } from '@/hooks/useAutoSend';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableNavItem } from './SortableNavItem';

interface AppLayoutProps {
  children: ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  gestorOnly?: boolean;
}

export const navItems: NavItem[] = [
  { href: '/conta', label: 'Minha Conta', icon: User },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/acordos', label: 'Meus Acordos', icon: FileText },
  { href: '/acordos/novo', label: 'Novo Acordo', icon: PlusCircle },
  { href: '/retornos', label: 'Retornos', icon: RotateCcw },
  { href: '/clientes', label: 'Clientes', icon: Users },
  { href: '/meta', label: 'Meta', icon: Target },
  { href: '/comissoes', label: 'Comissões', icon: DollarSign, adminOnly: true },
  { href: '/equipe/acordos', label: 'Acordos da Equipe', icon: Users, gestorOnly: true },
  { href: '/admin/usuarios', label: 'Usuários', icon: UserCog, adminOnly: true },
  { href: '/admin/equipes', label: 'Equipes', icon: UsersRound, adminOnly: true },
  { href: '/admin/auditoria', label: 'Auditoria', icon: FileSpreadsheet, adminOnly: true },
  { href: '/admin/financeiro', label: 'Financeiro', icon: Wallet, adminOnly: true },
  { href: '/admin/importar-devedores', label: 'Importar Devedores', icon: FileSpreadsheet, adminOnly: true },
  { href: '/admin/acionamento', label: 'UAZAPI', icon: MessageSquare, adminOnly: true },
  { href: '/admin/automacao-cobmais', label: 'Robô CobMais', icon: Bot, adminOnly: true },
  { href: '/campanhas-voz', label: 'Campanhas de Voz', icon: Volume2 },
  { href: '/inbox', label: 'WhatsApp Inbox', icon: MessageSquare, adminOnly: true },
  { href: '/aquecimento', label: 'Aquecimento', icon: Flame },
  { href: '/monitor-envios', label: 'Monitor Envios', icon: Activity, adminOnly: true },
  { href: '/admin/configurar-meta', label: 'API Oficial Meta', icon: MessageSquare, adminOnly: true },
  { href: '/admin/inbox-meta', label: 'Inbox Meta Oficial', icon: MessageSquare, adminOnly: true },
  { href: '/admin/envio-meta', label: 'Envio Meta', icon: Send, adminOnly: true },
  { href: '/admin/campanhas-meta', label: 'Campanhas', icon: BarChart3, adminOnly: true },
  { href: '/admin/meta-billing', label: 'Cobranças Meta', icon: CreditCard, adminOnly: true },
  { href: '/admin/meta-templates', label: 'Templates Meta', icon: MessageSquareText, adminOnly: true },
  { href: '/admin/sftp-ume', label: 'SFTP UME / Odres', icon: Download, adminOnly: true },
  { href: '/pagamentos-sftp', label: 'Pagamentos SFTP', icon: FileSpreadsheet, adminOnly: true },
  { href: '/admin/exportar-dados', label: 'Exportar Dados', icon: Download, adminOnly: true },
  { href: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { href: '/admin/mentoria', label: 'Mentoria WhatsApp', icon: Target, adminOnly: true },
  { href: '/admin/comite-novomundo', label: 'Comitê Novo Mundo', icon: BarChart3, adminOnly: true },
  { href: '/admin/validar-emails', label: 'Validar E-mails', icon: AtSign, adminOnly: true },
  { href: '/admin/notificacoes', label: 'Notificações', icon: Bell, adminOnly: true },
  { href: '/estrategias', label: 'Estratégias', icon: Target },
  { href: '/modelo-mensagem', label: 'Modelo Mensagem', icon: MessageSquareText },
  { href: '/admin/cotacoes', label: 'Cotações', icon: Coins, adminOnly: true },
  { href: '/admin/lembrete-meta', label: 'Lembrete Meta', icon: Bell, adminOnly: true },
  { href: '/calculadora-ume', label: 'Calculadora UME', icon: Coins },
  { href: '/cobmais', label: 'COBMAIS', icon: Search, adminOnly: true },
  { href: '/admin/calculadora-ume', label: 'Calculadora UME (lote)', icon: FileSpreadsheet, adminOnly: true },
  { href: '/admin/google-maps-leads', label: 'Google Maps Leads', icon: MapPin, adminOnly: true },
  { href: '/cliente-usa', label: 'AI Assistant (USA)', icon: Clapperboard },
  { href: '/admin/icred', label: 'iCred FGTS', icon: Coins, adminOnly: true },
  { href: '/admin/fabrica-videos', label: 'Fábrica de Vídeos', icon: Clapperboard, adminOnly: true },
  { href: '/admin/alerta-promo', label: 'Alerta de Promo', icon: Megaphone, adminOnly: true },
  { href: '/admin/loterias', label: 'Loterias', icon: Dices, adminOnly: true },
  { href: '/admin/benchmark', label: 'Benchmark Credores', icon: PresentationIcon, adminOnly: true },
  { href: '/investimentos', label: 'Investimentos', icon: GraduationCap, adminOnly: true },
  { href: '/admin/prospeccao-b2b', label: 'LinkedIn (B2B)', icon: Linkedin, adminOnly: true },
  { href: '/admin/certificado-digital', label: 'Certificado Digital', icon: FileKey2, adminOnly: true },
  { href: '/admin/ponto', label: 'Controle de Ponto', icon: Clock, adminOnly: true },
  { href: '/admin/blacklist', label: 'Blacklist', icon: Ban, adminOnly: true },
  { href: '/admin/dominios', label: 'Domínios', icon: Globe, adminOnly: true },
  { href: '/admin/meus-sites', label: 'Meus Sites', icon: Globe, adminOnly: true },
];


function applyCustomOrder(items: NavItem[], savedOrder: string[] | null): NavItem[] {
  if (!savedOrder || savedOrder.length === 0) return items;
  
  const itemMap = new Map(items.map(item => [item.href, item]));
  const ordered: NavItem[] = [];
  
  for (const href of savedOrder) {
    const item = itemMap.get(href);
    if (item) {
      ordered.push(item);
      itemMap.delete(href);
    }
  }
  
  // Append any items not in savedOrder at the end
  for (const item of itemMap.values()) {
    ordered.push(item);
  }
  
  return ordered;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { tr } = useClienteUsaLang();
  const { user, signOut } = useAuth();
  const { isAdmin, isGestor } = useUserRole();
  const { abasPermitidas, acordosCompartilhados, veCampanhas, equipeUme } = useUserPermissions();
  const somenteExtratorAmaral = ehAcessoSomenteExtratorAmaral(equipeUme);
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar } = useSidebarPreference(user?.id);
  const [sidebarOrder, setSidebarOrder] = useState<string[] | null>(null);
  const [inboxUnreadCount, setInboxUnreadCount] = useState(0);
  const [metaInboxUnreadCount, setMetaInboxUnreadCount] = useState(0);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { sendingCampaignId, sendingProgress } = useVoiceCampaignSending();
  const { autoSending, autoProgress } = useAutoSend();

  // Load sidebar order from profile
  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('sidebar_order')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data && (data as any).sidebar_order) {
          setSidebarOrder((data as any).sidebar_order as string[]);
        }
      });
  }, [user]);

  // Fetch inbox unread count
  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    if (somenteExtratorAmaral) { setInboxUnreadCount(0); return; }

    if (isAdmin || abasPermitidas?.includes('/inbox')) {
      // Check if user has shared inbox access
      const { data: perms } = await supabase
        .from('user_permissions')
        .select('inbox_compartilhado, acordos_compartilhados, concedido_por')
        .eq('user_id', user.id)
        .maybeSingle();

      const shared = (perms as any)?.inbox_compartilhado || (perms as any)?.acordos_compartilhados;
      const concedidoPor = (perms as any)?.concedido_por as string | null;

      if (isAdmin) {
        // Admin sees all their own instances unread count
        const { data: adminInstances } = await supabase
          .from('user_whatsapp_instances')
          .select('id')
          .eq('user_id', user.id)
          .eq('ativo', true);
        if (adminInstances && adminInstances.length > 0) {
          const ids = adminInstances.map(i => i.id);
          const { count } = await supabase
            .from('whatsapp_contatos')
            .select('id', { count: 'exact', head: true })
            .in('instancia_id', ids)
            .gt('nao_lido', 0).eq('arquivado', false);
          setInboxUnreadCount(count ?? 0);
          return;
        }
      } else if (shared && concedidoPor) {
        // Shared inbox: show unread from admin who granted access
        const { data: sharedInstances } = await supabase
          .from('user_whatsapp_instances')
          .select('id')
          .eq('user_id', concedidoPor)
          .eq('ativo', true);
        if (sharedInstances && sharedInstances.length > 0) {
          const ids = sharedInstances.map(i => i.id);
          const { count } = await supabase
            .from('whatsapp_contatos')
            .select('id', { count: 'exact', head: true })
            .in('instancia_id', ids)
            .gt('nao_lido', 0).eq('arquivado', false);
          setInboxUnreadCount(count ?? 0);
          return;
        }
      }
    }

    // Default: only own instances
    const { data: instances } = await supabase
      .from('user_whatsapp_instances')
      .select('id')
      .eq('user_id', user.id)
      .eq('ativo', true);
    
    if (!instances || instances.length === 0) {
      setInboxUnreadCount(0);
      return;
    }

    const instanceIds = instances.map(i => i.id);
    const { count } = await supabase
      .from('whatsapp_contatos')
      .select('id', { count: 'exact', head: true })
      .in('instancia_id', instanceIds)
      .gt('nao_lido', 0).eq('arquivado', false);
    
    setInboxUnreadCount(count ?? 0);
  }, [user, isAdmin, abasPermitidas, somenteExtratorAmaral]);

  // (as inscrições Realtime dos badges ficam consolidadas num único canal, mais abaixo)


  // Fetch Meta Inbox unread count
  const fetchMetaUnreadCount = useCallback(async () => {
    if (!user) return;
    if (somenteExtratorAmaral) { setMetaInboxUnreadCount(0); return; }
    // Lista de instâncias visíveis muda pouco: reaproveita por 5 min.
    const instanceIds = await cachedFetch<string[]>(`meta-ativas-ids:${user.id}`, 300_000, async () => {
      const { data, error } = await supabase
        .from('meta_whatsapp_instances')
        .select('id')
        .eq('ativo', true);
      if (error) throw error;
      return (data ?? []).map((i) => i.id);
    }).catch(() => [] as string[]);
    if (instanceIds.length === 0) {
      setMetaInboxUnreadCount(0);
      return;
    }
    // Contagem em uma única chamada no banco (permissão avaliada uma vez).
    const { data, error } = await (supabase as any).rpc('meta_inbox_nao_lidas_count', { _instancia_ids: instanceIds });
    if (!error) setMetaInboxUnreadCount(Number(data ?? 0));
  }, [user, somenteExtratorAmaral]);

  // Canal Realtime único para os dois badges, com debounce e guarda de aba visível.
  // Antes eram dois canais sem filtro: cada linha alterada em contatos disparava
  // uma consulta de contagem em todas as abas abertas de todos os funcionários.
  useEffect(() => {
    if (somenteExtratorAmaral) {
      setInboxUnreadCount(0);
      setMetaInboxUnreadCount(0);
      return;
    }
    fetchUnreadCount();
    fetchMetaUnreadCount();

    let tInbox: ReturnType<typeof setTimeout> | null = null;
    let tMeta: ReturnType<typeof setTimeout> | null = null;
    const agendar = (
      ref: 'inbox' | 'meta',
      fn: () => void,
    ) => {
      const atual = ref === 'inbox' ? tInbox : tMeta;
      if (atual) clearTimeout(atual);
      const id = setTimeout(() => {
        if (document.visibilityState !== 'visible') return;
        fn();
      }, 30000);
      if (ref === 'inbox') tInbox = id; else tMeta = id;
    };

    const channel = supabase
      .channel('unread-badges')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'whatsapp_contatos' }, () => {
        agendar('inbox', fetchUnreadCount);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meta_whatsapp_contatos' }, () => {
        agendar('meta', fetchMetaUnreadCount);
      })
      .subscribe();

    return () => {
      if (tInbox) clearTimeout(tInbox);
      if (tMeta) clearTimeout(tMeta);
      supabase.removeChannel(channel);
    };
  }, [fetchUnreadCount, fetchMetaUnreadCount, somenteExtratorAmaral]);

  // Save sidebar order with debounce
  const saveSidebarOrder = useCallback((newOrder: string[]) => {
    if (!user) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      supabase
        .from('profiles')
        .update({ sidebar_order: newOrder } as any)
        .eq('id', user.id)
        .then(() => {});
    }, 500);
  }, [user]);

  // Filter nav items based on role
  const filteredNavItems = navItems.filter((item) => {
    if (somenteExtratorAmaral) return item.href === '/pagamentos-sftp';
    // Educational-only owner area; explicitly excludes every other account.
    if (item.href === '/investimentos') return canAccessInvestments(user?.id, isAdmin);
    // Calculadora UME avulsa: todos os atendentes da equipe (exceto clientes USA).
    if (item.href === '/calculadora-ume') return isAdmin || !abasPermitidas?.includes('/cliente-usa');
    // Administradores globais mantêm acesso completo.
    // Admin com lista de abas salva vê só as marcadas (Usuários sempre visível).
    if (isAdmin) {
      if (item.href === '/admin/usuarios') return true;
      if (abasPermitidas) {
        if (item.href === '/admin/campanhas-meta') return veCampanhas || abasPermitidas.includes(item.href);
        return abasPermitidas.includes(item.href);
      }
      return true;
    }
    // Campanhas possui uma permissão explícita separada no editor.
    if (item.href === '/admin/campanhas-meta') return veCampanhas;
    if (abasPermitidas) {
      return abasPermitidas.includes(item.href);
    }
    if (item.adminOnly) return false;
    if (item.gestorOnly && !isGestor && !acordosCompartilhados) return false;
    return true;
  });

  // Apply custom order after filtering
  const orderedNavItems = applyCustomOrder(filteredNavItems, sidebarOrder);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = orderedNavItems.findIndex(item => item.href === active.id);
    const newIndex = orderedNavItems.findIndex(item => item.href === over.id);
    
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(orderedNavItems, oldIndex, newIndex);
    const newOrderHrefs = reordered.map(item => item.href);
    setSidebarOrder(newOrderHrefs);
    saveSidebarOrder(newOrderHrefs);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-primary text-primary-foreground p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={acordosIcon} alt="Meus Acordos" className="h-6 w-6" />
          <h1 className="text-lg font-bold">MEUS ACORDOS</h1>
        </div>
        <div className="flex items-center gap-2">
          {!somenteExtratorAmaral && <div className="text-primary-foreground">
            <PaymentReminders />
            <SomConversasToggle />
          </div>}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Fechar lista de abas' : 'Abrir lista de abas'}
            aria-expanded={mobileMenuOpen}
            aria-controls="app-sidebar"
            className="text-primary-foreground hover:bg-primary/80"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-background/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Sidebar */}
      <aside id="app-sidebar" className={cn(
        "fixed top-0 left-0 z-50 h-full w-64 bg-sidebar text-sidebar-foreground transform transition-transform duration-200 ease-in-out motion-reduce:transition-none",
        sidebarCollapsed ? "lg:-translate-x-full lg:invisible lg:pointer-events-none" : "lg:translate-x-0 lg:visible",
        mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          <div className="shrink-0 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src={acordosIcon} alt="Meus Acordos" className="h-8 w-8" />
                <h1 className="text-xl font-bold">MEUS ACORDOS</h1>
              </div>
              {!somenteExtratorAmaral && <><PaymentReminders /><SomConversasToggle /></>}
            </div>
            <p className="text-sm opacity-80 mt-2 ml-10">{user?.email}</p>
          </div>

          <ScrollArea className="flex-1">
            <nav className="px-4">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={orderedNavItems.map(item => item.href)}
                  strategy={verticalListSortingStrategy}
                >
                  {orderedNavItems.map((item) => (
                    <SortableNavItem
                      key={item.href}
                      id={item.href}
                      href={item.href}
                      label={somenteExtratorAmaral ? 'Extrator de pagamentos / Amaral' : tr(item.label)}
                      icon={item.icon}
                      isActive={location.pathname === item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      badge={
                        item.href === '/inbox'
                          ? inboxUnreadCount
                          : item.href === '/admin/inbox-meta'
                            ? metaInboxUnreadCount
                            : undefined
                      }
                      statusBadge={
                        item.href === '/campanhas-voz' && sendingCampaignId && sendingProgress
                          ? `${sendingProgress.sent + sendingProgress.errors}/${sendingProgress.total}`
                          : item.href === '/admin/acionamento' && autoSending && autoProgress
                            ? `${autoProgress.current}/${autoProgress.total}`
                            : undefined
                      }
                    />
                  ))}
                </SortableContext>
              </DndContext>
            </nav>
          </ScrollArea>

          <div className="shrink-0 p-4 border-t border-sidebar-border">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent/50"
              onClick={handleSignOut}
            >
              <LogOut className="h-5 w-5" />
              <span>{tr('Sair')}</span>
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "pt-16 lg:pt-0 min-h-screen transition-[margin] duration-200 ease-in-out motion-reduce:transition-none",
        sidebarCollapsed ? "lg:ml-0" : "lg:ml-64"
      )}>
        <div className="hidden lg:flex sticky top-0 z-30 h-14 shrink-0 items-center gap-3 border-b bg-background px-6">
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleSidebar}
                  aria-label={sidebarCollapsed ? 'Mostrar lista de abas' : 'Ocultar lista de abas'}
                  aria-expanded={!sidebarCollapsed}
                  aria-controls="app-sidebar"
                >
                  {sidebarCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{sidebarCollapsed ? 'Mostrar lista de abas' : 'Ocultar lista de abas'}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {!somenteExtratorAmaral && sidebarCollapsed && <PaymentReminders />}
          {!somenteExtratorAmaral && <SomConversasToggle />}
        </div>
        <div className="p-6">
          {somenteExtratorAmaral ? children : <PontoGate>{children}</PontoGate>}
        </div>
      </main>

      {/* Global Retorno Alert Checker */}
      {!somenteExtratorAmaral && <>
        <RetornoAlertChecker />
        <MetaAtendenteNotifier />
        <InatividadeFlutuante />
        <PontoLembreteFlutuante />
      </>}


    </div>
  );
}
