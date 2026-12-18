import { lazy, Suspense } from "react";
import { retryImport } from "@/lib/lazyWithRetry";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { canAccessInvestments } from "@/lib/investmentMath";
import { useUserPermissions } from "@/hooks/useUserPermissions";
import { ehAcessoSomenteExtratorAmaral, ROTA_EXTRATOR_AMARAL } from "@/lib/acessoAmaral";
import { useInitialRoute } from "@/hooks/useInitialRoute";
import { AutoSendProvider } from "@/hooks/useAutoSend";
import { WhatsAppSendingProvider } from "@/contexts/WhatsAppSendingContext";
import { VoiceCampaignSendingProvider } from "@/contexts/VoiceCampaignSendingContext";
import { EnvioMetaSendingProvider, useEnvioMetaSending } from "@/contexts/EnvioMetaSendingContext";
import { MetaCallProvider } from "@/contexts/MetaCallContext";

import CampanhasFlutuante from "@/components/meta/CampanhasFlutuante";

// Code-split: each route becomes its own chunk to reduce initial bundle.
const Auth = lazy(() => retryImport(() => import("./pages/Auth")));
const Dashboard = lazy(() => retryImport(() => import("./pages/Dashboard")));
const PropostaBuenoAmerica = lazy(() => retryImport(() => import("./pages/PropostaBuenoAmerica")));
const Acordos = lazy(() => retryImport(() => import("./pages/Acordos")));
const NovoAcordo = lazy(() => retryImport(() => import("./pages/NovoAcordo")));
const AcordoDetalhe = lazy(() => retryImport(() => import("./pages/AcordoDetalhe")));
const EditarAcordo = lazy(() => retryImport(() => import("./pages/EditarAcordo")));
const Comissoes = lazy(() => retryImport(() => import("./pages/Comissoes")));
const AdminUsuarios = lazy(() => retryImport(() => import("./pages/AdminUsuarios")));
const AdminEquipes = lazy(() => retryImport(() => import("./pages/AdminEquipes")));
const EquipeAcordos = lazy(() => retryImport(() => import("./pages/EquipeAcordos")));
const MinhaConta = lazy(() => retryImport(() => import("./pages/MinhaConta")));
const UsuarioComissoes = lazy(() => retryImport(() => import("./pages/UsuarioComissoes")));
const NovoAcordoAdmin = lazy(() => retryImport(() => import("./pages/NovoAcordoAdmin")));
const Retornos = lazy(() => retryImport(() => import("./pages/Retornos")));
const Auditoria = lazy(() => retryImport(() => import("./pages/Auditoria")));
const Financeiro = lazy(() => retryImport(() => import("./pages/Financeiro")));
const NotFound = lazy(() => retryImport(() => import("./pages/NotFound")));
const PixPublico = lazy(() => retryImport(() => import("./pages/PixPublico")));
const PortalConsulta = lazy(() => retryImport(() => import("./pages/PortalConsulta")));
const ConsultaResultado = lazy(() => retryImport(() => import("./pages/ConsultaResultado")));
const ImportarDevedores = lazy(() => retryImport(() => import("./pages/ImportarDevedores")));
const PoliticaPrivacidade = lazy(() => retryImport(() => import("./pages/PoliticaPrivacidade")));
const AntifraudePage = lazy(() => retryImport(() => import("./pages/Antifraude")));
const Clientes = lazy(() => retryImport(() => import("./pages/Clientes")));
const DevedorDetalhe = lazy(() => retryImport(() => import("./pages/DevedorDetalhe")));
const CredorDashboard = lazy(() => retryImport(() => import("./pages/CredorDashboard")));
const Acionamento = lazy(() => retryImport(() => import("./pages/Acionamento")));
const MetaPessoal = lazy(() => retryImport(() => import("./pages/MetaPessoal")));
const AutomacaoCobMais = lazy(() => retryImport(() => import("./pages/AutomacaoCobMais")));
const CampanhasVoz = lazy(() => retryImport(() => import("./pages/CampanhasVoz")));
const WhatsAppInbox = lazy(() => retryImport(() => import("./pages/WhatsAppInbox")));
const Aquecimento = lazy(() => retryImport(() => import("./pages/Aquecimento")));
const MonitorEnvios = lazy(() => retryImport(() => import("./pages/MonitorEnvios")));
const ExportarDados = lazy(() => retryImport(() => import("./pages/ExportarDados")));
const CertificadoDigital = lazy(() => retryImport(() => import("./pages/CertificadoDigital")));
const RedirectBoleto = lazy(() => retryImport(() => import("./pages/RedirectBoleto")));
const RedirectAppUme = lazy(() => retryImport(() => import("./pages/RedirectAppUme")));
const RedirectVerificarProposta = lazy(() => retryImport(() => import("./pages/RedirectVerificarProposta")));

const Relatorios = lazy(() => retryImport(() => import("./pages/Relatorios")));
const SftpUme = lazy(() => retryImport(() => import("./pages/SftpUme")));
const PagamentosSftp = lazy(() => retryImport(() => import("./pages/PagamentosSftp")));
const MentoriaWhatsApp = lazy(() => retryImport(() => import("./pages/MentoriaWhatsApp")));
const ComiteNovoMundo = lazy(() => retryImport(() => import("./pages/ComiteNovoMundo")));
const ValidarEmails = lazy(() => retryImport(() => import("./pages/ValidarEmails")));
const Notificacoes = lazy(() => retryImport(() => import("./pages/Notificacoes")));
const Estrategias = lazy(() => retryImport(() => import("./pages/Estrategias")));
const ModeloMensagem = lazy(() => retryImport(() => import("./pages/ModeloMensagem")));
const ConfigurarMeta = lazy(() => retryImport(() => import("./pages/ConfigurarMeta")));
const EnvioMeta = lazy(() => retryImport(() => import("./pages/EnvioMeta")));
const InboxMeta = lazy(() => retryImport(() => import("./pages/InboxMeta")));
const MetaBilling = lazy(() => retryImport(() => import("./pages/MetaBilling")));
const MetaTemplates = lazy(() => retryImport(() => import("./pages/MetaTemplates")));
const Consultoria = lazy(() => retryImport(() => import("./pages/Consultoria")));
const Cotacoes = lazy(() => retryImport(() => import("./pages/Cotacoes")));
const LembreteMeta = lazy(() => retryImport(() => import("./pages/LembreteMeta")));
const GoogleMapsLeads = lazy(() => retryImport(() => import("./pages/GoogleMapsLeads")));
const IcredOportunidades = lazy(() => retryImport(() => import("./pages/IcredOportunidades")));
const FabricaVideos = lazy(() => retryImport(() => import("./pages/FabricaVideos")));
const ClienteUsa = lazy(() => retryImport(() => import("./pages/ClienteUsa")));
const ProspeccaoB2B = lazy(() => retryImport(() => import("./pages/ProspeccaoB2B")));
const PontoAdmin = lazy(() => retryImport(() => import("./pages/PontoAdmin")));
const Blacklist = lazy(() => retryImport(() => import("./pages/Blacklist")));
const AdminDominios = lazy(() => retryImport(() => import("./pages/AdminDominios")));
const AlertaPromo = lazy(() => retryImport(() => import("./pages/AlertaPromo")));
const Loterias = lazy(() => retryImport(() => import("./pages/Loterias")));
const BenchmarkPublico = lazy(() => retryImport(() => import("./pages/BenchmarkPublico")));
const BenchmarkLinks = lazy(() => retryImport(() => import("./pages/BenchmarkLinks")));
const Investimentos = lazy(() => retryImport(() => import("./pages/Investimentos")));
const CalculadoraAtendimento = lazy(() => retryImport(() => import("./pages/CalculadoraAtendimento")));
const Cobmais = lazy(() => retryImport(() => import("./pages/Cobmais")));
const CalculadoraUme = lazy(() => retryImport(() => import("./pages/CalculadoraUme")));
const MeusSites = lazy(() => retryImport(() => import("./pages/MeusSites")));
const CampanhasMeta = lazy(() => retryImport(() => import("./pages/CampanhasMeta")));

const TenantLayout = lazy(() => retryImport(() => import("./pages/tenant/TenantLayout")));

// Evita o efeito "o site fica atualizando sozinho": sem refetch ao focar a janela,
// dados considerados frescos por 60s e sem refetch em segundo plano.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchIntervalInBackground: false,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      retry: 1,
    },
  },
});

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center">Carregando...</div>
);

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const initial = useInitialRoute();
  
  if (loading || (user && initial.loading)) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }
  
  if (user) {
    return <Navigate to={initial.path} replace />;
  }
  
  return <>{children}</>;
}

function DashboardRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, isGestor, loading: roleLoading } = useUserRole();
  const { abasPermitidas, isLoading: permLoading } = useUserPermissions();
  const initial = useInitialRoute();

  if (loading || roleLoading || permLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const allowed = isAdmin || isGestor || !abasPermitidas || abasPermitidas.includes('/dashboard');
  if (!allowed) {
    return <Navigate to={initial.path} replace />;
  }

  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  
  if (loading || roleLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
}

function PermissionRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, isGestor, loading: roleLoading } = useUserRole();
  const { abasPermitidas, isLoading: permLoading } = useUserPermissions();
  const location = useLocation();
  
  if (loading || roleLoading || permLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  if (isAdmin) {
    return <>{children}</>;
  }
  
  if (abasPermitidas && abasPermitidas.includes(location.pathname)) {
    return <>{children}</>;
  }

  if (!abasPermitidas && isGestor) {
    return <>{children}</>;
  }
  
  return <Navigate to="/dashboard" replace />;
}

function InvestmentRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  if (loading || roleLoading) return <PageFallback />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!canAccessInvestments(user.id, isAdmin)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function MetaCampaignRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { veCampanhas, isLoading: permLoading } = useUserPermissions();
  const { jobs } = useEnvioMetaSending();
  if (loading || roleLoading || permLoading) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin && !veCampanhas && !jobs.some(job => job.user_id !== user.id)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function GestorRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isGestor, isAdmin, loading: roleLoading } = useUserRole();
  
  if (loading || roleLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  if (!isGestor && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
}

function AmaralAccessGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { equipeUme, isLoading: permLoading } = useUserPermissions();
  const location = useLocation();

  if (loading || (user && permLoading)) return <PageFallback />;
  if (user && ehAcessoSomenteExtratorAmaral(equipeUme)) {
    const aba = new URLSearchParams(location.search).get('aba');
    if (location.pathname !== '/pagamentos-sftp' || aba !== 'extrator') {
      return <Navigate to={ROTA_EXTRATOR_AMARAL} replace />;
    }
  }
  return <>{children}</>;
}

function CampanhasFlutuanteVisivel() {
  const { user } = useAuth();
  const { equipeUme } = useUserPermissions();
  if (user && ehAcessoSomenteExtratorAmaral(equipeUme)) return null;
  return <CampanhasFlutuante />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AutoSendProvider>
          <WhatsAppSendingProvider>
          <VoiceCampaignSendingProvider>
          <EnvioMetaSendingProvider>
          <MetaCallProvider>
          <Suspense fallback={<PageFallback />}>

          <AmaralAccessGate>
          <Routes>
            <Route path="/" element={<Navigate to="/ume" replace />} />
            <Route path="/novomundo" element={<Navigate to="/ume" replace />} />
            <Route path="/consulta/novomundo/:cpf" element={<ConsultaNovoMundoRedirect />} />
            <Route path="/ir/boleto" element={<RedirectBoleto />} />
            <Route path="/app-ume" element={<RedirectAppUme />} />
            <Route path="/ir/verificar-proposta-odres" element={<RedirectVerificarProposta />} />
            <Route path="/pix/:id" element={<PixPublico />} />
            {/* Tenant routes (multi-tenant) — MUST come before /:creditor to avoid clash */}
            <Route path="/avatusbarbearia" element={<TenantLayout />}>
              <Route index element={<Navigate to="envio-meta" replace />} />
              <Route path="envio-meta" element={<ProtectedRoute><EnvioMeta /></ProtectedRoute>} />
              <Route path="api-meta" element={<ProtectedRoute><ConfigurarMeta /></ProtectedRoute>} />
              <Route path="inbox" element={<ProtectedRoute><InboxMeta /></ProtectedRoute>} />
              <Route path="cobrancas" element={<ProtectedRoute><MetaBilling /></ProtectedRoute>} />
            </Route>
            <Route path="/inbox" element={<PermissionRoute><WhatsAppInbox /></PermissionRoute>} />
            <Route path="/consultoria/*" element={<Consultoria />} />
            <Route path="/:creditor" element={<PortalConsulta />} />
            <Route path="/consulta/:creditor/:cpf" element={<ConsultaResultado />} />
            <Route path="/proposta/residencial-bueno-america" element={<PropostaBuenoAmerica />} />
            <Route path="/politica-de-privacidade" element={<PoliticaPrivacidade />} />
            <Route path="/antifraude" element={<AntifraudePage />} />
            <Route path="/credor/:slug/dashboard" element={<CredorDashboard />} />
            <Route path="/benchmark/:token" element={<BenchmarkPublico />} />
            <Route path="/auth" element={<PublicRoute><Auth /></PublicRoute>} />
            <Route path="/dashboard" element={<DashboardRoute><Dashboard /></DashboardRoute>} />
            <Route path="/acordos" element={<ProtectedRoute><Acordos /></ProtectedRoute>} />
            <Route path="/acordos/novo" element={<ProtectedRoute><NovoAcordo /></ProtectedRoute>} />
            <Route path="/acordos/:id" element={<ProtectedRoute><AcordoDetalhe /></ProtectedRoute>} />
            <Route path="/acordos/:id/editar" element={<ProtectedRoute><EditarAcordo /></ProtectedRoute>} />
            <Route path="/retornos" element={<ProtectedRoute><Retornos /></ProtectedRoute>} />
            <Route path="/clientes" element={<ProtectedRoute><Clientes /></ProtectedRoute>} />
            <Route path="/clientes/:id" element={<ProtectedRoute><DevedorDetalhe /></ProtectedRoute>} />
            <Route path="/comissoes" element={<PermissionRoute><Comissoes /></PermissionRoute>} />
            <Route path="/conta" element={<ProtectedRoute><MinhaConta /></ProtectedRoute>} />
            <Route path="/equipe/acordos" element={<PermissionRoute><EquipeAcordos /></PermissionRoute>} />
            <Route path="/admin/usuarios" element={<PermissionRoute><AdminUsuarios /></PermissionRoute>} />
            <Route path="/admin/usuarios/:userId/comissoes" element={<AdminRoute><UsuarioComissoes /></AdminRoute>} />
            <Route path="/admin/usuarios/:userId/novo-acordo" element={<AdminRoute><NovoAcordoAdmin /></AdminRoute>} />
            <Route path="/admin/equipes" element={<PermissionRoute><AdminEquipes /></PermissionRoute>} />
            <Route path="/admin/auditoria" element={<PermissionRoute><Auditoria /></PermissionRoute>} />
            <Route path="/admin/financeiro" element={<PermissionRoute><Financeiro /></PermissionRoute>} />
            <Route path="/admin/importar-devedores" element={<PermissionRoute><ImportarDevedores /></PermissionRoute>} />
            <Route path="/admin/acionamento" element={<PermissionRoute><Acionamento /></PermissionRoute>} />
            <Route path="/admin/automacao-cobmais" element={<PermissionRoute><AutomacaoCobMais /></PermissionRoute>} />
            <Route path="/meta" element={<ProtectedRoute><MetaPessoal /></ProtectedRoute>} />
            <Route path="/campanhas-voz" element={<PermissionRoute><CampanhasVoz /></PermissionRoute>} />
            <Route path="/aquecimento" element={<ProtectedRoute><Aquecimento /></ProtectedRoute>} />
            <Route path="/monitor-envios" element={<PermissionRoute><MonitorEnvios /></PermissionRoute>} />
            <Route path="/admin/exportar-dados" element={<PermissionRoute><ExportarDados /></PermissionRoute>} />
            <Route path="/relatorios" element={<ProtectedRoute><Relatorios /></ProtectedRoute>} />
            <Route path="/admin/sftp-ume" element={<AdminRoute><SftpUme /></AdminRoute>} />
            <Route path="/pagamentos-sftp" element={<PermissionRoute><PagamentosSftp /></PermissionRoute>} />
            <Route path="/admin/mentoria" element={<AdminRoute><MentoriaWhatsApp /></AdminRoute>} />
            <Route path="/admin/comite-novomundo" element={<AdminRoute><ComiteNovoMundo /></AdminRoute>} />
            <Route path="/admin/validar-emails" element={<AdminRoute><ValidarEmails /></AdminRoute>} />
            <Route path="/admin/notificacoes" element={<PermissionRoute><Notificacoes /></PermissionRoute>} />
            <Route path="/admin/certificado-digital" element={<AdminRoute><CertificadoDigital /></AdminRoute>} />
            <Route path="/estrategias" element={<PermissionRoute><Estrategias /></PermissionRoute>} />
            <Route path="/modelo-mensagem" element={<ProtectedRoute><ModeloMensagem /></ProtectedRoute>} />
            <Route path="/admin/configurar-meta" element={<PermissionRoute><ConfigurarMeta /></PermissionRoute>} />
            <Route path="/admin/envio-meta" element={<PermissionRoute><EnvioMeta /></PermissionRoute>} />
            <Route path="/admin/campanhas-meta" element={<MetaCampaignRoute><CampanhasMeta /></MetaCampaignRoute>} />
            <Route path="/admin/inbox-meta" element={<PermissionRoute><InboxMeta /></PermissionRoute>} />
            <Route path="/admin/meta-billing" element={<AdminRoute><MetaBilling /></AdminRoute>} />
            <Route path="/admin/meta-templates" element={<PermissionRoute><MetaTemplates /></PermissionRoute>} />
            <Route path="/admin/cotacoes" element={<AdminRoute><Cotacoes /></AdminRoute>} />
            <Route path="/admin/lembrete-meta" element={<AdminRoute><LembreteMeta /></AdminRoute>} />
            <Route path="/admin/google-maps-leads" element={<PermissionRoute><GoogleMapsLeads /></PermissionRoute>} />
            <Route path="/admin/icred" element={<PermissionRoute><IcredOportunidades /></PermissionRoute>} />
            <Route path="/admin/fabrica-videos" element={<PermissionRoute><FabricaVideos /></PermissionRoute>} />
            <Route path="/admin/prospeccao-b2b" element={<PermissionRoute><ProspeccaoB2B /></PermissionRoute>} />
            <Route path="/cliente-usa" element={<PermissionRoute><ClienteUsa /></PermissionRoute>} />
            <Route path="/admin/ponto" element={<AdminRoute><PontoAdmin /></AdminRoute>} />
             <Route path="/admin/blacklist" element={<PermissionRoute><Blacklist /></PermissionRoute>} />
              <Route path="/admin/dominios" element={<AdminRoute><AdminDominios /></AdminRoute>} />
              <Route path="/admin/alerta-promo" element={<AdminRoute><AlertaPromo /></AdminRoute>} />
              <Route path="/admin/loterias" element={<AdminRoute><Loterias /></AdminRoute>} />
              <Route path="/admin/benchmark" element={<AdminRoute><BenchmarkLinks /></AdminRoute>} />
              <Route path="/investimentos" element={<InvestmentRoute><Investimentos /></InvestmentRoute>} />
              <Route path="/cobmais" element={<PermissionRoute><Cobmais /></PermissionRoute>} />
              <Route path="/calculadora-ume" element={<ProtectedRoute><CalculadoraAtendimento /></ProtectedRoute>} />
              <Route path="/admin/calculadora-ume" element={<AdminRoute><CalculadoraUme /></AdminRoute>} />
              <Route path="/admin/meus-sites" element={<PermissionRoute><MeusSites /></PermissionRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
          </AmaralAccessGate>
          </Suspense>
          <CampanhasFlutuanteVisivel />
          </MetaCallProvider>
          </EnvioMetaSendingProvider>

          </VoiceCampaignSendingProvider>
          </WhatsAppSendingProvider>
          </AutoSendProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

function ConsultaNovoMundoRedirect() {
  const { cpf } = useParams();
  return <Navigate to={`/consulta/ume/${cpf ?? ''}`} replace />;
}

export default App;

