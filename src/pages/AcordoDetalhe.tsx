import { invalidarRecebimentos } from '@/lib/recebimentosPorCredor';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { CopyButton } from '@/components/CopyButton';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import successSound from '@/assets/success-sound.mp3';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { formatarMoeda, formatarData } from '@/lib/comissao';
import { getEmpresaLabel } from '@/lib/empresaLabels';
import { gerarTermoAcordoPdf } from '@/lib/termoAcordoPdf';
import { ArrowLeft, Check, Clock, Calendar, User, DollarSign, Phone, Pencil, X, Send, Trash2, MessageCircle, Download, Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Tables } from '@/integrations/supabase/types';
import { FormalizarTermoDialog } from '@/components/acordos/FormalizarTermoDialog';
import { VincularUmeLegado } from '@/components/acordos/VincularUmeLegado';

type Acordo = Tables<'acordos'>;
type Pagamento = Tables<'pagamentos'>;

export default function AcordoDetalhe() {
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [acordo, setAcordo] = useState<Acordo | null>(null);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [funcionarioNome, setFuncionarioNome] = useState<string | null>(null);
  const [instanciaInfo, setInstanciaInfo] = useState<{ nome: string | null; telefone: string | null } | null>(null);
  const [editandoDataPagamento, setEditandoDataPagamento] = useState<string | null>(null);
  const [novaDataPagamento, setNovaDataPagamento] = useState<string>('');
  const [editandoComissao, setEditandoComissao] = useState<string | null>(null);
  const [novaComissao, setNovaComissao] = useState<string>('');
  const [editandoValorParcela, setEditandoValorParcela] = useState<string | null>(null);
  const [novoValorParcela, setNovoValorParcela] = useState<string>('');
  const [enviandoWhatsApp, setEnviandoWhatsApp] = useState<string | null>(null);
  const [editandoDataVencimento, setEditandoDataVencimento] = useState<string | null>(null);
  const [novaDataVencimento, setNovaDataVencimento] = useState<string>('');
  const [modoSelecao, setModoSelecao] = useState(false);
  const [selecionadas, setSelecionadas] = useState<Set<string>>(new Set());
  const [excluindoLote, setExcluindoLote] = useState(false);
  const [isQuebraAcordo, setIsQuebraAcordo] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [metaOrigem, setMetaOrigem] = useState<{ contatoId: string; instanciaId: string; telefone?: string | null; bsuid?: string | null } | null>(null);

  // Verifica se o usuário logado é o dono do acordo
  const isOwner = acordo?.user_id === user?.id;
  const canEdit = isOwner || isAdmin;

  const baixarTermo = async () => {
    if (!acordo) return;
    setGerandoPdf(true);
    try {
      await gerarTermoAcordoPdf({ acordo, pagamentos });
      toast({ title: 'Termo gerado', description: 'O PDF do acordo foi baixado.' });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível gerar o termo',
        description: error instanceof Error ? error.message : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setGerandoPdf(false);
    }
  };

  useEffect(() => {
    async function loadAcordo() {
      if (!user || !id) return;

      try {
        // RLS cuida do acesso - gestores/admins podem ver acordos da equipe
        const { data: acordoData, error: acordoError } = await supabase
          .from('acordos')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (acordoError) throw acordoError;
        if (!acordoData) {
          navigate('/acordos');
          return;
        }
        setAcordo(acordoData);
        if (acordoData.termo_meta_contato_id && acordoData.termo_meta_instancia_id) {
          const { data: contatoMeta } = await supabase
            .from('meta_whatsapp_contatos')
            .select('id, instancia_id, telefone, bsuid')
            .eq('id', acordoData.termo_meta_contato_id)
            .maybeSingle();
          setMetaOrigem(contatoMeta ? {
            contatoId: contatoMeta.id,
            instanciaId: contatoMeta.instancia_id,
            telefone: contatoMeta.telefone,
            bsuid: contatoMeta.bsuid,
          } : null);
        }

        // Se não for o dono, buscar nome do funcionário
        if (acordoData.user_id !== user.id) {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('nome')
            .eq('id', acordoData.user_id)
            .maybeSingle();
          
          if (profileData) {
            setFuncionarioNome(profileData.nome);
          }
        }

        // Buscar instância vinculada ao acordo (se houver)
        const instId = (acordoData as any).instancia_negociacao_id as string | null | undefined;
        if (instId) {
          const { data: instData } = await supabase
            .from('user_whatsapp_instances')
            .select('nome, telefone')
            .eq('id', instId)
            .maybeSingle();
          if (instData) setInstanciaInfo({ nome: instData.nome, telefone: instData.telefone });
          else setInstanciaInfo(null);
        } else {
          setInstanciaInfo(null);
        }

        const { data: pagamentosData, error: pagamentosError } = await supabase
          .from('pagamentos')
          .select('*')
          .eq('acordo_id', id)
          .order('numero_parcela', { ascending: true });

        if (pagamentosError) throw pagamentosError;
        setPagamentos(pagamentosData || []);

        // Verificar se é QUEBRA DE ACORDO (status 'quebrado' OU última parcela pendente vencida há mais de 10 dias)
        if (acordoData.status === 'quebrado') {
          setIsQuebraAcordo(true);
        } else {
          const parcelasPendentes = (pagamentosData || []).filter(p => p.status === 'pendente');
          if (parcelasPendentes.length > 0) {
            const ultimaParcelaPendente = parcelasPendentes.reduce((max, p) => 
              p.data_prevista > max.data_prevista ? p : max
            );
            const dezDiasAtras = new Date();
            dezDiasAtras.setDate(dezDiasAtras.getDate() - 10);
            const dezDiasAtrasStr = dezDiasAtras.toISOString().split('T')[0];
            setIsQuebraAcordo(ultimaParcelaPendente.data_prevista < dezDiasAtrasStr);
          } else {
            setIsQuebraAcordo(false);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar acordo:', error);
        navigate('/acordos');
      } finally {
        setLoading(false);
      }
    }

    loadAcordo();
  }, [user, id, navigate]);

  const marcarBoletoEnviado = async () => {
    if (!acordo) return;
    
    try {
      const novoStatus = !acordo.boleto_enviado;
      
      const { error } = await supabase
        .from('acordos')
        .update({ boleto_enviado: novoStatus })
        .eq('id', acordo.id);

      if (error) throw error;

      setAcordo({ ...acordo, boleto_enviado: novoStatus });
      
      toast({
        title: novoStatus ? 'Boleto marcado como enviado!' : 'Status do boleto atualizado',
        description: novoStatus 
          ? 'O cliente foi notificado sobre o boleto.' 
          : 'O boleto foi desmarcado.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível atualizar o status do boleto.',
      });
    }
  };

  const marcarComoPago = async (pagamentoId: string) => {
    try {
      const pagamento = pagamentos.find(p => p.id === pagamentoId);
      const { data, error } = await supabase.rpc('definir_pagamento_parcela_global', {
        p_pagamento_id: pagamentoId,
        p_pago: true,
      });

      if (error) throw error;
      const resultado = data as { data_paga?: string; status_acordo?: string } | null;
      const dataHoje = resultado?.data_paga || new Date().toISOString().split('T')[0];

      // Reproduzir som de sucesso
      const audio = new Audio(successSound);
      audio.play().catch(err => console.log('Erro ao reproduzir som:', err));

      // Atualizar meta pessoal do funcionário no localStorage
      if (pagamento && user) {
        const valor = Number(pagamento.valor_parcela);
        const uid = user.id;
        const currentDay = new Date().toISOString().slice(0, 10);
        const currentMonth = new Date().toISOString().slice(0, 7);
        
        const diarioKey = `meta_recebido_diario_${uid}_${currentDay}`;
        const mensalKey = `meta_recebido_mensal_${uid}_${currentMonth}`;
        const metaDiariaKey = `acionamento_meta_diaria_${uid}`;
        const metaMensalKey = `acionamento_meta_mensal_${uid}`;
        
        const prevDiario = Number(localStorage.getItem(diarioKey)) || 0;
        const novoDiario = prevDiario + valor;
        localStorage.setItem(diarioKey, String(novoDiario));
        
        const prevMensal = Number(localStorage.getItem(mensalKey)) || 0;
        const novoMensal = prevMensal + valor;
        localStorage.setItem(mensalKey, String(novoMensal));

        // Verificar se atingiu metas
        const metaDiaria = Number(localStorage.getItem(metaDiariaKey)) || 0;
        const metaMensal = Number(localStorage.getItem(metaMensalKey)) || 0;

        if (metaDiaria > 0 && prevDiario < metaDiaria && novoDiario >= metaDiaria) {
          // Tocar som de celebração
          const celebrationAudio = new Audio(successSound);
          celebrationAudio.play().catch(() => {});
          setTimeout(() => celebrationAudio.play().catch(() => {}), 300);
          toast({
            title: '🎉 Meta Diária Atingida!',
            description: `Parabéns! Você alcançou sua meta diária de R$ ${metaDiaria.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}!`,
          });
        }

        if (metaMensal > 0 && prevMensal < metaMensal && novoMensal >= metaMensal) {
          const celebrationAudio = new Audio(successSound);
          setTimeout(() => {
            celebrationAudio.play().catch(() => {});
            setTimeout(() => celebrationAudio.play().catch(() => {}), 300);
          }, 1500);
          toast({
            title: '🏆 Meta Mensal Atingida!',
            description: `Incrível! Você alcançou sua meta mensal de R$ ${metaMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}!`,
          });
        }
      }

      setPagamentos(prev =>
        prev.map(p =>
          p.id === pagamentoId
            ? { ...p, status: 'pago', data_paga: dataHoje }
            : p
        )
      );

      if (acordo && resultado?.status_acordo) {
        setAcordo({ ...acordo, status: resultado.status_acordo });
      }

      void invalidarRecebimentos(queryClient);
      toast({
        title: 'Parcela marcada como paga!',
        description: 'A comissão foi liberada.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível atualizar a parcela.',
      });
    }
  };

  const desmarcarComoPago = async (pagamentoId: string) => {
    try {
      const pagamento = pagamentos.find(p => p.id === pagamentoId);
      const { data, error } = await supabase.rpc('definir_pagamento_parcela_global', {
        p_pagamento_id: pagamentoId,
        p_pago: false,
      });

      if (error) throw error;
      const resultado = data as { status_acordo?: string } | null;

      // Reverter meta pessoal do funcionário no localStorage
      if (pagamento && user) {
        const valor = Number(pagamento.valor_parcela);
        const uid = user.id;
        const currentDay = new Date().toISOString().slice(0, 10);
        const currentMonth = new Date().toISOString().slice(0, 7);
        
        const diarioKey = `meta_recebido_diario_${uid}_${currentDay}`;
        const mensalKey = `meta_recebido_mensal_${uid}_${currentMonth}`;
        
        const prevDiario = Number(localStorage.getItem(diarioKey)) || 0;
        localStorage.setItem(diarioKey, String(Math.max(0, prevDiario - valor)));
        
        const prevMensal = Number(localStorage.getItem(mensalKey)) || 0;
        localStorage.setItem(mensalKey, String(Math.max(0, prevMensal - valor)));
      }

      setPagamentos(prev =>
        prev.map(p =>
          p.id === pagamentoId
            ? { ...p, status: 'pendente', data_paga: null }
            : p
        )
      );

      if (acordo && resultado?.status_acordo) {
        setAcordo({ ...acordo, status: resultado.status_acordo });
      }

      void invalidarRecebimentos(queryClient);
      toast({
        title: 'Parcela desmarcada',
        description: 'O pagamento foi revertido para pendente.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível desmarcar a parcela.',
      });
    }
  };

  const atualizarDataPagamento = async (pagamentoId: string, novaData: string) => {
    if (!novaData) {
      toast({ variant: 'destructive', title: 'Data inválida', description: 'Informe a data do pagamento.' });
      return;
    }
    try {
      const { data, error } = await supabase.rpc('editar_parcela_acordo_proprio' as any, {
        p_pagamento_id: pagamentoId,
        p_novo_valor: null,
        p_nova_data_paga: novaData,
      });

      if (error) throw error;

      const resultado = data as {
        data_paga?: string;
        valor_total?: number;
        valor_medio_parcela?: number;
        comissao_total?: number;
      } | null;
      const dataPersistida = resultado?.data_paga || novaData;
      void invalidarRecebimentos(queryClient);

      setPagamentos(prev =>
        prev.map(p =>
          p.id === pagamentoId ? { ...p, data_paga: dataPersistida } : p
        )
      );
      if (resultado && acordo) {
        setAcordo({
          ...acordo,
          valor_total: resultado.valor_total ?? acordo.valor_total,
          valor_parcela: resultado.valor_medio_parcela ?? acordo.valor_parcela,
          comissao_total: resultado.comissao_total ?? acordo.comissao_total,
        });
      }

      setEditandoDataPagamento(null);
      setNovaDataPagamento('');

      toast({
        title: 'Data atualizada!',
        description: 'A data de pagamento foi corrigida.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível atualizar a data.',
      });
    }
  };

  const atualizarComissaoParcela = async (pagamentoId: string, novoValor: number) => {
    try {
      const { error } = await supabase
        .from('pagamentos')
        .update({ comissao_parcela: novoValor })
        .eq('id', pagamentoId);

      if (error) throw error;

      setPagamentos(prev =>
        prev.map(p =>
          p.id === pagamentoId ? { ...p, comissao_parcela: novoValor } : p
        )
      );

      setEditandoComissao(null);
      setNovaComissao('');

      toast({
        title: 'Comissão atualizada!',
        description: `Novo valor: ${formatarMoeda(novoValor)}`,
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível atualizar a comissão.',
      });
    }
  };

  const atualizarValorParcela = async (pagamentoId: string, novoValor: number) => {
    if (!acordo) return;
    if (isNaN(novoValor) || novoValor <= 0) {
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Informe um valor maior que zero.' });
      return;
    }
    try {
      const { data, error } = await supabase.rpc('editar_parcela_acordo_proprio', {
        p_pagamento_id: pagamentoId,
        p_novo_valor: novoValor,
        p_nova_data_paga: null,
      });
      if (error) throw error;

      const resultado = data as {
        valor_parcela?: number;
        comissao_parcela?: number;
        valor_total?: number;
        valor_medio_parcela?: number;
        comissao_total?: number;
      } | null;
      const valorPersistido = resultado?.valor_parcela ?? novoValor;
      const totalPersistido = resultado?.valor_total ?? acordo.valor_total;

      setPagamentos(prev =>
        prev.map(p => (p.id === pagamentoId ? {
          ...p,
          valor_parcela: valorPersistido,
          comissao_parcela: resultado?.comissao_parcela ?? p.comissao_parcela,
        } : p))
      );
      setAcordo(prev => (prev ? {
        ...prev,
        valor_total: totalPersistido,
        valor_parcela: resultado?.valor_medio_parcela ?? prev.valor_parcela,
        comissao_total: resultado?.comissao_total ?? prev.comissao_total,
      } : prev));
      setEditandoValorParcela(null);
      setNovoValorParcela('');

      void invalidarRecebimentos(queryClient);
      toast({
        title: 'Parcela atualizada!',
        description: `Novo valor: ${formatarMoeda(valorPersistido)} • Total: ${formatarMoeda(totalPersistido)}`,
      });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível atualizar o valor da parcela.' });
    }
  };

  const handleMarcarQuebrado = async () => {
    if (!acordo) return;
    const { data: s } = await supabase.auth.getUser();
    const nota = `[${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}] Marcado como quebrado no credor por ${s.user?.email ?? 'admin'}.`;
    const { error } = await supabase.from('acordos').update({ status: 'quebrado', observacoes: [acordo.observacoes, nota].filter(Boolean).join('\n') } as never).eq('id', acordo.id);
    if (error) { toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível marcar o acordo como quebrado.' }); return; }
    void invalidarRecebimentos(queryClient);
    toast({ title: 'Acordo marcado como quebrado' });
    window.location.reload();
  };

  const handleExcluirAcordo = async () => {
    if (!acordo) return;

    try {
      const { error } = await supabase.rpc('delete_acordo_atomico' as any, { p_acordo_id: acordo.id });
      if (error) throw error;

      void invalidarRecebimentos(queryClient);
      toast({
        title: 'Acordo excluído',
        description: 'O acordo foi removido com sucesso.',
      });

      navigate(isOwner ? '/acordos' : '/equipe/acordos');
    } catch (error: any) {
      console.error('Erro ao excluir acordo:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: error?.message || 'Não foi possível excluir o acordo.',
      });
    }
  };

  const atualizarDataVencimento = async (pagamentoId: string, novaData: string) => {
    try {
      const { error } = await supabase.rpc('alterar_vencimento_parcela_global', {
        p_pagamento_id: pagamentoId,
        p_nova_data: novaData,
      });

      if (error) throw error;

      setPagamentos(prev =>
        prev.map(p =>
          p.id === pagamentoId ? { ...p, data_prevista: novaData } : p
        )
      );

      setEditandoDataVencimento(null);
      setNovaDataVencimento('');

      toast({
        title: 'Data de vencimento atualizada!',
        description: 'A data foi corrigida com sucesso.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível atualizar a data de vencimento.',
      });
    }
  };

  const enviarLembreteParcela = async (pagamento: Pagamento) => {
    if (!acordo?.cliente_telefone) {
      toast({
        variant: 'destructive',
        title: 'Telefone não cadastrado',
        description: 'Este cliente não possui telefone cadastrado.',
      });
      return;
    }

    setEnviandoWhatsApp(pagamento.id);

    try {
      // Extrair primeiro nome do cliente
      const primeiroNome = acordo.cliente_nome.split(' ')[0];
      
      // Formatar número da parcela (1ª, 2ª, 3ª, etc.)
      const numeroParcela = `${pagamento.numero_parcela}ª`;
      
      // Formatar valor
      const valorFormatado = formatarMoeda(pagamento.valor_parcela);
      
      // Formatar data
      const dataVencimento = formatarData(pagamento.data_prevista);
      
      const mensagem = `Olá ${primeiroNome}, meu nome é Rodrigo e sou do departamento de acordos das Lojas Novo Mundo. Estou entrando em contato para informar que a ${numeroParcela} parcela no valor de ${valorFormatado} vence no dia ${dataVencimento}. Você já possui o boleto ou gostaria que enviássemos novamente?`;

      // Fetch active instance for credentials
      const { data: instData } = await supabase
        .from('user_whatsapp_instances')
        .select('id, server_url, instance_token')
        .eq('user_id', user!.id)
        .eq('ativo', true)
        .eq('apenas_lembretes', false)
        .limit(1)
        .maybeSingle();

      const sendBody: any = { telefone: acordo.cliente_telefone, mensagem };
      if (instData) {
        sendBody.uazapi_server_url = instData.server_url;
        sendBody.uazapi_instance_token = instData.instance_token;
        sendBody.instancia_id = instData.id;
      }

      const { error } = await supabase.functions.invoke('send-whatsapp', {
        body: sendBody,
      });

      if (error) throw error;

      toast({
        title: 'Mensagem enviada!',
        description: 'O lembrete foi enviado via WhatsApp.',
      });
    } catch (error) {
      console.error('Erro ao enviar WhatsApp:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao enviar',
        description: 'Não foi possível enviar a mensagem.',
      });
    } finally {
      setEnviandoWhatsApp(null);
    }
  };

  const excluirParcela = async (pagamentoId: string, numeroParcela: number) => {
    try {
      const { error } = await supabase.rpc('excluir_parcela_pendente' as any, { p_pagamento_id: pagamentoId });

      if (error) throw error;

      setPagamentos(prev => prev.filter(p => p.id !== pagamentoId));

      toast({
        title: 'Parcela excluída',
        description: `A parcela ${numeroParcela} foi removida com sucesso.`,
      });
    } catch (error: any) {
      console.error('Erro ao excluir parcela:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: error?.message || 'Não foi possível excluir a parcela.',
      });
    }
  };

  const podeExcluirParcela = (p: Pagamento) => isAdmin || (isOwner && p.status !== 'pago');

  const toggleSelecionada = (pagamentoId: string) => {
    setSelecionadas(prev => {
      const next = new Set(prev);
      if (next.has(pagamentoId)) next.delete(pagamentoId);
      else next.add(pagamentoId);
      return next;
    });
  };

  const sairModoSelecao = () => {
    setModoSelecao(false);
    setSelecionadas(new Set());
  };

  const excluirSelecionadas = async () => {
    const alvos = pagamentos.filter(p => selecionadas.has(p.id) && podeExcluirParcela(p));
    if (alvos.length === 0) return;
    setExcluindoLote(true);
    const excluidos: string[] = [];
    const falhas: string[] = [];
    for (const p of alvos) {
      const { error } = await supabase.rpc('excluir_parcela_pendente' as any, { p_pagamento_id: p.id });
      if (error) {
        console.error('Erro ao excluir parcela:', p.numero_parcela, error);
        falhas.push(`Parcela ${p.numero_parcela}: ${error.message}`);
      } else {
        excluidos.push(p.id);
      }
    }
    if (excluidos.length > 0) {
      setPagamentos(prev => prev.filter(p => !excluidos.includes(p.id)));
    }
    setExcluindoLote(false);
    sairModoSelecao();
    if (falhas.length === 0) {
      toast({
        title: 'Parcelas excluídas',
        description: `${excluidos.length} parcela(s) removida(s) com sucesso.`,
      });
    } else {
      toast({
        variant: 'destructive',
        title: `${excluidos.length} excluída(s), ${falhas.length} com erro`,
        description: falhas.slice(0, 3).join(' • '),
      });
    }
  };

  if (loading || !acordo) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </AppLayout>
    );
  }

  const parcelasPagas = pagamentos.filter(p => p.status === 'pago').length;
  const comissaoRecebida = pagamentos
    .filter(p => p.status === 'pago')
    .reduce((sum, p) => sum + Number(p.comissao_parcela), 0);
  const comissaoPendente = pagamentos
    .filter(p => p.status === 'pendente')
    .reduce((sum, p) => sum + Number(p.comissao_parcela), 0);

  return (
    <AppLayout>
      <div className="space-y-6">
        {acordo.termo_formalizacao_status === 'pendente' && (
          <FormalizarTermoDialog
            open
            acordo={acordo}
            pagamentos={pagamentos}
            metaOrigem={metaOrigem}
            onComplete={() => setAcordo((current) => current ? { ...current, termo_formalizacao_status: 'concluido' } : current)}
          />
        )}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => {
            let origem: string | null = null;
            try { origem = sessionStorage.getItem('acordo-detalhe:origem'); } catch {}
            try { sessionStorage.removeItem('acordo-detalhe:origem'); } catch {}
            navigate(origem || (isOwner ? '/acordos' : '/equipe/acordos'));
          }}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              {acordo.cliente_nome}
              <CopyButton value={acordo.cliente_nome} label="Nome" preserveText />
            </h1>
            <p className="text-muted-foreground">
              {funcionarioNome && <span className="text-primary font-medium">{funcionarioNome} • </span>}
              Acordo criado em {formatarData(acordo.criado_em)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={baixarTermo} disabled={gerandoPdf}>
              {gerandoPdf ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
              Baixar termo em PDF
            </Button>
            {canEdit && acordo.status === 'ativo' && (
              <>
                <Button
                  variant={acordo.boleto_enviado ? "secondary" : "outline"}
                  size="sm"
                  onClick={marcarBoletoEnviado}
                >
                  {acordo.boleto_enviado ? (
                    <>
                      <Check className="h-4 w-4 mr-1" />
                      Boleto Enviado
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-1" />
                      Boleto Enviado
                    </>
                  )}
                </Button>
                {(isAdmin || isOwner) && <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/acordos/${acordo.id}/editar`)}
                >
                  <Pencil className="h-4 w-4 mr-1" />
                  Editar
                </Button>}
              </>
            )}
            {isAdmin && acordo.status !== 'ativo' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/acordos/${acordo.id}/editar`)}
              >
                <Pencil className="h-4 w-4 mr-1" />
                Editar (Admin)
              </Button>
            )}
            {isAdmin && acordo.status === 'ativo' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm">Quebrado na UME</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Marcar acordo como quebrado?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Use quando o acordo já foi quebrado ou cancelado no backoffice do credor. O histórico é preservado e o portal volta a mostrar a dívida em aberto.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleMarcarQuebrado}>Marcar como quebrado</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {/* Botão de excluir acordo: admin sempre; dono apenas se NÃO houver parcelas pagas */}
            {(isAdmin || (isOwner && parcelasPagas === 0)) && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="h-4 w-4 mr-1" />
                    Excluir
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                    <AlertDialogDescription>
                      Tem certeza que deseja excluir o acordo de <strong>{acordo.cliente_nome}</strong>?
                      Esta ação não pode ser desfeita e todos os pagamentos associados serão removidos.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleExcluirAcordo}>
                      Excluir
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {isOwner && parcelasPagas > 0 && !isAdmin && (
              <Badge variant="outline" className="text-xs">
                Acordo com parcela paga — exclua apenas parcelas pendentes
              </Badge>
            )}
            {!canEdit && (
              <Badge variant="outline" className="text-sm">
                Somente Leitura
              </Badge>
            )}
            {isQuebraAcordo && (
              <Badge variant="destructive" className="bg-red-600 text-white font-bold text-sm">
                QUEBRA DE ACORDO
              </Badge>
            )}
            <Badge
              variant={
                acordo.status === 'ativo' ? 'default' :
                acordo.status === 'concluido' ? 'secondary' : 'destructive'
              }
              className="text-sm"
            >
              {acordo.status === 'ativo' ? 'Ativo' :
               acordo.status === 'concluido' ? 'Concluído' : 
               acordo.status === 'quebrado' ? 'Quebrado' : 'Cancelado'}
            </Badge>
          </div>
        </div>

        {/* Cards de resumo */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <DollarSign className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Valor Total</p>
                  <p className="text-xl font-bold">{formatarMoeda(acordo.valor_total)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Calendar className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Parcelas</p>
                  <p className="text-xl font-bold">{parcelasPagas} / {acordo.parcelas}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {isAdmin && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Check className="h-8 w-8 text-secondary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Comissão Recebida</p>
                    <p className="text-xl font-bold text-secondary">{formatarMoeda(comissaoRecebida)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {isAdmin && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Clock className="h-8 w-8 text-warning" />
                  <div>
                    <p className="text-sm text-muted-foreground">Comissão Pendente</p>
                    <p className="text-xl font-bold text-warning">{formatarMoeda(comissaoPendente)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {isAdmin && acordo.status === 'ativo' && ['mundo_da_moda', 'odres_cred'].includes(acordo.empresa) && (
          <VincularUmeLegado key={acordo.id} acordoId={acordo.id} vinculado={acordo.ume_renegotiation_id} onVinculado={(renegociacaoId) => {
            setAcordo(atual => atual ? { ...atual, ume_renegotiation_id: renegociacaoId } : atual);
            void queryClient.invalidateQueries({ queryKey: ['acordos'] });
            toast({ title: 'Vínculo oficial salvo', description: 'Valores e pagamentos preservados. Você já pode solicitar a parcela no portal.' });
          }} />
        )}

        {/* Detalhes do acordo */}
        <Card>
          <CardHeader>
            <CardTitle>Detalhes do Acordo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Dias em Atraso</p>
                <p className="font-medium">{acordo.dias_atraso} dias</p>
              </div>
              {isAdmin && (
                <div>
                  <p className="text-sm text-muted-foreground">Percentual de Comissão</p>
                  <p className="font-medium">{acordo.percentual_comissao}%</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Valor por Parcela</p>
                <p className="font-medium">{formatarMoeda(acordo.valor_parcela)}</p>
              </div>
              {isAdmin && (
                <div>
                  <p className="text-sm text-muted-foreground">Comissão por Parcela</p>
                  <p className="font-medium">{formatarMoeda(acordo.comissao_total / acordo.parcelas)}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Primeiro Pagamento</p>
                <p className="font-medium">{formatarData(acordo.data_primeiro_pagamento)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Empresa</p>
                <p className="font-medium">
                  {getEmpresaLabel(acordo.empresa)}
                </p>
              </div>
              {isAdmin && (
                <div>
                  <p className="text-sm text-muted-foreground">Comissão Total</p>
                  <p className="font-medium text-secondary">{formatarMoeda(acordo.comissao_total)}</p>
                </div>
              )}
            </div>
            {(acordo.cliente_cpf || acordo.cliente_telefone) && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm font-medium mb-2">Dados do Cliente</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {acordo.cliente_cpf && (
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-sm text-muted-foreground">CPF</p>
                        <div className="flex items-center gap-1">
                          <p className="font-medium">{acordo.cliente_cpf}</p>
                          <CopyButton value={acordo.cliente_cpf} label="CPF" />
                        </div>
                      </div>
                    </div>
                  )}
                  {acordo.cliente_telefone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-sm text-muted-foreground">Telefone</p>
                        <div className="flex items-center gap-1">
                          <p className="font-medium">{acordo.cliente_telefone}</p>
                          <CopyButton value={acordo.cliente_telefone} label="Telefone" />
                        </div>
                </div>
              </div>
            )}
            {instanciaInfo && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm font-medium mb-2">Instância WhatsApp</p>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{instanciaInfo.nome || 'Instância'}</p>
                    {instanciaInfo.telefone && (
                      <p className="text-xs text-muted-foreground">{instanciaInfo.telefone}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
                </div>
              </div>
            )}
            {acordo.observacoes && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-muted-foreground">Observações</p>
                <p className="mt-1">{acordo.observacoes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lista de parcelas */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Parcelas</CardTitle>
            {pagamentos.some(podeExcluirParcela) && !modoSelecao && (
              <Button
                size="sm"
                variant="outline"
                className="text-destructive hover:bg-destructive/10"
                onClick={() => setModoSelecao(true)}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Selecionar parcelas
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {modoSelecao && (
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 p-3 rounded-lg border bg-muted/40">
                <p className="text-sm font-medium">
                  {selecionadas.size} parcela(s) selecionada(s)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const elegiveis = pagamentos
                        .filter(p => p.status !== 'pago' && podeExcluirParcela(p))
                        .map(p => p.id);
                      setSelecionadas(prev =>
                        prev.size === elegiveis.length ? new Set() : new Set(elegiveis)
                      );
                    }}
                  >
                    Selecionar todas
                  </Button>
                  <Button size="sm" variant="ghost" onClick={sairModoSelecao}>
                    Cancelar
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={selecionadas.size === 0 || excluindoLote}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Excluir selecionadas
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir parcelas selecionadas</AlertDialogTitle>
                        <AlertDialogDescription>
                          Tem certeza que deseja excluir as parcelas{' '}
                          {pagamentos
                            .filter(p => selecionadas.has(p.id) && p.status !== 'pago' && podeExcluirParcela(p))
                            .map(p => p.numero_parcela)
                            .join(', ')}
                          ? Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={excluirSelecionadas}>Excluir</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            )}
            <div className="space-y-3">
              {pagamentos.map((pagamento) => (
                <div
                  key={pagamento.id}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    pagamento.status === 'pago' ? 'bg-secondary/5 border-secondary/20' : 'bg-card'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {modoSelecao && (
                      <Checkbox
                        checked={selecionadas.has(pagamento.id)}
                        disabled={!podeExcluirParcela(pagamento)}
                        onCheckedChange={() => toggleSelecionada(pagamento.id)}
                        aria-label={`Selecionar parcela ${pagamento.numero_parcela}`}
                      />
                    )}
                    <div className={`p-2 rounded-full ${
                      pagamento.status === 'pago' ? 'bg-secondary/20' : 'bg-muted'
                    }`}>
                      {pagamento.status === 'pago' ? (
                        <Check className="h-4 w-4 text-secondary" />
                      ) : (
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">Parcela {pagamento.numero_parcela}</p>
                      <div className="text-sm text-muted-foreground flex items-center gap-1 flex-wrap">
                        {editandoDataVencimento === pagamento.id ? (
                          <span className="flex items-center gap-1">
                            <span>Vencimento:</span>
                            <Input
                              type="date"
                              value={novaDataVencimento}
                              onChange={(e) => setNovaDataVencimento(e.target.value)}
                              className="h-7 w-36 text-sm"
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 text-secondary hover:text-secondary"
                              onClick={() => atualizarDataVencimento(pagamento.id, novaDataVencimento)}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0"
                              onClick={() => {
                                setEditandoDataVencimento(null);
                                setNovaDataVencimento('');
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </span>
                        ) : (
                          <span className="flex items-center gap-1">
                            <span>Vencimento: {formatarData(pagamento.data_prevista)}</span>
                             {pagamento.status === 'pendente' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-5 w-5 p-0"
                                onClick={() => {
                                  setEditandoDataVencimento(pagamento.id);
                                  setNovaDataVencimento(pagamento.data_prevista);
                                }}
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                            )}
                          </span>
                        )}
                        {pagamento.status === 'pago' && pagamento.data_paga && (
                          <>
                            <span>•</span>
                            {editandoDataPagamento === pagamento.id ? (
                              <span className="flex items-center gap-1">
                                <span>Pago em:</span>
                                <Input
                                  type="date"
                                  value={novaDataPagamento}
                                  onChange={(e) => setNovaDataPagamento(e.target.value)}
                                  className="h-7 w-36 text-sm"
                                />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 text-secondary hover:text-secondary"
                                  onClick={() => atualizarDataPagamento(pagamento.id, novaDataPagamento)}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0"
                                  onClick={() => {
                                    setEditandoDataPagamento(null);
                                    setNovaDataPagamento('');
                                  }}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <span>Pago em: {formatarData(pagamento.data_paga)}</span>
                                 {canEdit && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-5 w-5 p-0"
                                    onClick={() => {
                                      setEditandoDataPagamento(pagamento.id);
                                      setNovaDataPagamento(pagamento.data_paga || '');
                                    }}
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </Button>
                                )}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      {canEdit && editandoValorParcela === pagamento.id ? (
                        <div className="flex items-center gap-1 justify-end">
                          <span className="text-sm text-muted-foreground">R$</span>
                          <Input
                            type="text"
                            value={novoValorParcela}
                            onChange={(e) => setNovoValorParcela(e.target.value)}
                            className="h-7 w-24 text-sm text-right"
                            placeholder="0,00"
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-secondary hover:text-secondary"
                            onClick={() => {
                              const valor = parseFloat(novoValorParcela.replace(/\./g, '').replace(',', '.'));
                              atualizarValorParcela(pagamento.id, valor);
                            }}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0"
                            onClick={() => { setEditandoValorParcela(null); setNovoValorParcela(''); }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <p className="font-medium flex items-center gap-1 justify-end">
                          {formatarMoeda(pagamento.valor_parcela)}
                           {canEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-5 w-5 p-0"
                              onClick={() => {
                                setEditandoValorParcela(pagamento.id);
                                setNovoValorParcela(String(pagamento.valor_parcela).replace('.', ','));
                              }}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          )}
                        </p>
                      )}
                      {isAdmin && (editandoComissao === pagamento.id ? (
                        <div className="flex items-center gap-1 justify-end">
                          <span className="text-sm text-muted-foreground">R$</span>
                          <Input
                            type="text"
                            value={novaComissao}
                            onChange={(e) => setNovaComissao(e.target.value)}
                            className="h-6 w-20 text-sm text-right"
                            placeholder="0,00"
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-secondary hover:text-secondary"
                            onClick={() => {
                              const valor = parseFloat(novaComissao.replace(',', '.'));
                              if (!isNaN(valor)) {
                                atualizarComissaoParcela(pagamento.id, valor);
                              }
                            }}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0"
                            onClick={() => {
                              setEditandoComissao(null);
                              setNovaComissao('');
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-secondary flex items-center gap-1 justify-end">
                          Comissão: {formatarMoeda(pagamento.comissao_parcela)}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-5 w-5 p-0"
                            onClick={() => {
                              setEditandoComissao(pagamento.id);
                              setNovaComissao(String(pagamento.comissao_parcela).replace('.', ','));
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                        </p>
                      ))}
                    </div>
                    {!modoSelecao && podeExcluirParcela(pagamento) && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir Parcela</AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja excluir a parcela {pagamento.numero_parcela}?
                              Esta ação não pode ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => excluirParcela(pagamento.id, pagamento.numero_parcela)}>
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    {pagamento.status === 'pendente' && acordo.cliente_telefone && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-600 hover:bg-green-50 hover:text-green-700 border-green-300"
                        onClick={() => enviarLembreteParcela(pagamento)}
                        disabled={enviandoWhatsApp === pagamento.id}
                      >
                        <MessageCircle className="h-4 w-4" />
                      </Button>
                    )}
                    {pagamento.status === 'pendente' && (
                      <Button
                        size="sm"
                        onClick={() => marcarComoPago(pagamento.id)}
                      >
                        Marcar Pago
                      </Button>
                    )}
                    {pagamento.status === 'pago' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => desmarcarComoPago(pagamento.id)}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Desmarcar
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
