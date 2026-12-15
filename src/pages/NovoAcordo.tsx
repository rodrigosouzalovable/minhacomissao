import { useDiasAtrasoSftp } from '@/hooks/useDiasAtrasoSftp';
import { useCredorPorCpf } from '@/lib/credorPorCpf';
import { dataDocumentoISO, normalizarDocumentoAcordo, pagamentosDocumento, totalParcelasDocumento, validarParcelasDocumento, type ParcelaDocumento } from '@/lib/acordoDocumento';
import { ParcelasDocumentoEditor } from '@/components/acordos/ParcelasDocumentoEditor';
import { invalidarRecebimentos } from '@/lib/recebimentosPorCredor';
import { useQueryClient } from '@tanstack/react-query';
import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { calcularComissao, calcularComissaoMundoDaModa, calcularPercentualComissaoMundoDaModa, formatarMoeda, gerarParcelas, gerarParcelasMundoDaModa, tabelaComissoes, tabelaComissoesMundoDaModa, tabelaComissoesFuncionario, calcularPercentualComissaoFuncionario } from '@/lib/comissao';
import { getEmpresaLabel } from '@/lib/empresaLabels';
import { z } from 'zod';
import { ArrowLeft, Calculator, AlertCircle, Sparkles, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ImageDataExtractor, ExtractedData } from '@/components/ImageDataExtractor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConfirmarTelefoneDialog } from '@/components/acordos/ConfirmarTelefoneDialog';
import { FormalizarTermoDialog } from '@/components/acordos/FormalizarTermoDialog';
import type { Tables } from '@/integrations/supabase/types';
// Comissão do funcionário fica visível apenas para admin.
const MOSTRAR_COMISSAO_FUNCIONARIO: boolean = false;
const acordoSchema = z.object({
  clienteNome: z.string().min(2, 'Nome do cliente é obrigatório').max(200, 'Nome muito longo'),
  clienteCpf: z.string().min(14, 'CPF incompleto').max(14, 'CPF inválido').refine(val => val.replace(/\D/g, '').length === 11, {
    message: 'CPF deve ter 11 dígitos'
  }),
  clienteTelefone: z.string().min(15, 'Telefone incompleto').max(15, 'Telefone inválido').refine(val => val.replace(/\D/g, '').length === 11, {
    message: 'Telefone deve ter 11 dígitos'
  }),
  valorTotal: z.number().positive('Valor deve ser maior que zero'),
  parcelas: z.number().int().positive().min(1, 'Mínimo 1 parcela').max(120, 'Máximo 120 parcelas'),
  valorPrimeiraParcela: z.number().nonnegative().optional(),
  valorDemaisParcelas: z.number().nonnegative().optional(),
  dataPrimeiroPagamento: z.string().min(1, 'Data é obrigatória'),
  diasAtraso: z.number().int().min(0, 'Dias em atraso não pode ser negativo').max(9999),
  observacoes: z.string().trim().min(3, 'Informe o número que falou com o cliente').max(50, 'Máximo 50 caracteres')
});

// Funções de máscara
const formatNome = (value: string) => {
  // Permite apenas letras (maiúsculas/minúsculas), acentos e espaços
  return value.replace(/[^a-zA-ZÀ-ÿ\s]/g, '');
};
const formatCpf = (value: string) => {
  const numbers = value.replace(/\D/g, '').slice(0, 11);
  return numbers.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};
const isCpfCompleto = (cpf: string): boolean => {
  const apenasNumeros = cpf.replace(/\D/g, '');
  return apenasNumeros.length === 11;
};
const isTelefoneCompleto = (telefone: string): boolean => {
  const apenasNumeros = telefone.replace(/\D/g, '');
  return apenasNumeros.length === 11;
};
const formatPhone = (value: string) => {
  const numbers = value.replace(/\D/g, '').slice(0, 11);
  if (numbers.length <= 10) {
    return numbers.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  }
  return numbers.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
};
const formatCurrencyDisplay = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};
const parseCurrency = (value: string): number => {
  // Remove "R$", espaços e pontos de milhar, converte vírgula para ponto decimal
  const cleaned = value.replace(/[R$\s.]/g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
};
export default function NovoAcordo() {
  const queryClient = useQueryClient();
  const {
    user
  } = useAuth();
  const { isAdmin } = useUserRole();
  const { permiteCpfDuplicado } = useUserPermissions();
  
  const navigate = useNavigate();
  const location = useLocation();
  const {
    toast
  } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [nomeError, setNomeError] = useState('');
  const [cpfError, setCpfError] = useState('');
  const [cpfDuplicateError, setCpfDuplicateError] = useState('');
  const [cpfDuplicateWarning, setCpfDuplicateWarning] = useState('');
  const [cpfQuebraInfo, setCpfQuebraInfo] = useState('');
  const [checkingCpf, setCheckingCpf] = useState(false);
  const [telefoneError, setTelefoneError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const [confirmarTelefoneOpen, setConfirmarTelefoneOpen] = useState(false);
  const [telefoneConfirmado, setTelefoneConfirmado] = useState('');
  const [formalizacao, setFormalizacao] = useState<{ acordo: Tables<'acordos'>; pagamentos: Tables<'pagamentos'>[] } | null>(null);
  const metaOrigem = (location.state as { metaOrigem?: { contatoId: string; instanciaId: string; telefone?: string | null; bsuid?: string | null; clienteNome?: string } } | null)?.metaOrigem ?? null;
  const handleNomeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const filteredValue = formatNome(rawValue);
    if (/\d/.test(rawValue)) {
      setNomeError('Este campo aceita apenas letras');
      setTimeout(() => setNomeError(''), 3000);
    }
    setForm({
      ...form,
      clienteNome: filteredValue
    });
  };
  const [empresa, setEmpresa] = useState<'ume_novo_mundo' | 'mundo_da_moda' | 'odres_cred' | null>(null);
  const [empresaSugerida, setEmpresaSugerida] = useState<string>('');
  const [instanciaNegociacaoId, setInstanciaNegociacaoId] = useState<string>('');
  const [instanciasMinimizado, setInstanciasMinimizado] = useState<boolean>(() => localStorage.getItem('novoAcordo:instanciasMinimizado') === '1');
  const [instancias, setInstancias] = useState<Array<{ id: string; nome: string | null; telefone: string | null; ativo: boolean }>>([]);
  const [instanciaBusca, setInstanciaBusca] = useState('');

  // Admin: selecionar operador ao qual o acordo será vinculado
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [operadores, setOperadores] = useState<Array<{ id: string; nome: string | null; email: string | null }>>([]);
  useEffect(() => {
    if (user && !selectedUserId) setSelectedUserId(user.id);
  }, [user, selectedUserId]);
  useEffect(() => {
    if (!isAdmin) return;
    supabase
      .from('profiles')
      .select('id, nome, email')
      .order('nome', { ascending: true })
      .then(({ data }) => setOperadores((data as any) || []));
  }, [isAdmin]);

  // Carrega instâncias do operador selecionado (ou do próprio usuário)
  useEffect(() => {
    const targetUserId = isAdmin ? (selectedUserId || user?.id) : user?.id;
    if (!targetUserId) return;
    setInstanciaNegociacaoId('');
    supabase
      .from('user_whatsapp_instances')
      .select('id, nome, telefone, ativo')
      .eq('user_id', targetUserId)
      .order('ativo', { ascending: false })
      .order('ordem', { ascending: true })
      .then(({ data }) => setInstancias((data as any) || []));
  }, [user, isAdmin, selectedUserId]);
  const [parcelasDocumento, setParcelasDocumento] = useState<ParcelaDocumento[]>([]);
  // Guarda as parcelas importadas originais: mudar o número de parcelas tecla a tecla
  // nunca deve encurtar/perder os valores importados.
  const parcelasOriginaisRef = useRef<ParcelaDocumento[]>([]);
  const [totalDocumentoDivergente, setTotalDocumentoDivergente] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('ai');
  const [form, setForm] = useState({
    clienteNome: '',
    clienteCpf: '',
    clienteTelefone: '',
    valorTotal: '',
    parcelas: '',
    valorPrimeiraParcela: '',
    valorDemaisParcelas: '',
    dataPrimeiroPagamento: '',
    diasAtraso: '',
    observacoes: ''
  });
  const atrasoLivre = isAdmin || empresa === 'ume_novo_mundo';
  const atrasoSftp = useDiasAtrasoSftp(form.clienteCpf);
  useEffect(() => {
    if (atrasoSftp.isFetching) return;
    setForm(prev => {
      const dias = atrasoLivre ? prev.diasAtraso || (atrasoSftp.data != null ? String(atrasoSftp.data) : '')
        : atrasoSftp.data != null ? String(atrasoSftp.data) : '';
      return dias === prev.diasAtraso ? prev : { ...prev, diasAtraso: dias };
    });
  }, [atrasoSftp.data, atrasoSftp.isFetching, form.clienteCpf, form.diasAtraso, atrasoLivre]);

  useEffect(() => {
    if (!metaOrigem) return;
    setForm((current) => ({
      ...current,
      clienteNome: current.clienteNome || metaOrigem.clienteNome || '',
      clienteTelefone: current.clienteTelefone || formatPhone((metaOrigem.telefone || '').replace(/^55(?=\d{10,11}$)/, '')),
    }));
  }, [metaOrigem]);

  // Prefill vindo do diálogo "+" do Inbox Meta
  const prefill = (location.state as { prefill?: {
    nome?: string; cpf?: string; telefone?: string; total?: number; parcelas?: number; primeiroVencimento?: string;
    dias?: string; empresa?: 'ume_novo_mundo' | 'mundo_da_moda' | 'odres_cred' | null; operadorId?: string | null; observacao?: string;
  } } | null)?.prefill ?? null;
  const prefillAplicado = useRef(false);
  useEffect(() => {
    if (!prefill || prefillAplicado.current) return;
    prefillAplicado.current = true;
    const n = prefill.parcelas || 0;
    const tot = prefill.total || 0;
    const cent = Math.round(tot * 100);
    const base = n > 0 ? Math.floor(cent / n) / 100 : 0;
    setActiveTab('manual');
    setForm((c) => ({
      ...c,
      clienteNome: prefill.nome ? formatNome(prefill.nome) : c.clienteNome,
      clienteCpf: prefill.cpf ? formatCpf(prefill.cpf) : c.clienteCpf,
      clienteTelefone: prefill.telefone ? formatPhone(prefill.telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')) : c.clienteTelefone,
      valorTotal: tot > 0 ? formatCurrencyDisplay(tot) : c.valorTotal,
      parcelas: n > 0 ? String(n) : c.parcelas,
      valorPrimeiraParcela: base > 0 ? formatCurrencyDisplay(base) : c.valorPrimeiraParcela,
      valorDemaisParcelas: base > 0 ? formatCurrencyDisplay(base) : c.valorDemaisParcelas,
      dataPrimeiroPagamento: prefill.primeiroVencimento || c.dataPrimeiroPagamento,
      diasAtraso: prefill.dias || c.diasAtraso,
      observacoes: prefill.observacao || c.observacoes,
    }));
    if (prefill.empresa) setEmpresa(prefill.empresa);
    if (prefill.operadorId) setSelectedUserId(prefill.operadorId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handler para dados extraídos pela IA
  const handleDataExtracted = (data: ExtractedData) => {
    const documento = normalizarDocumentoAcordo(data);
    const rows = documento.parcelas_detalhadas || [];
    setParcelasDocumento(rows);
    parcelasOriginaisRef.current = rows;
    setTotalDocumentoDivergente(documento.divergencia_valor_documento ? documento.valor_total_documento ?? null : null);
    setEmpresa(null);
    setEmpresaSugerida('');
    setTelefoneConfirmado('');
    setForm({
      clienteNome: documento.cliente_nome || '',
      clienteCpf: formatCpf(documento.cliente_cpf || ''),
      clienteTelefone: '',
      valorTotal: documento.valor_total ? formatCurrencyDisplay(documento.valor_total) : '',
      parcelas: documento.parcelas?.toString() || '',
      valorPrimeiraParcela: documento.valor_parcela ? formatCurrencyDisplay(documento.valor_parcela) : '',
      valorDemaisParcelas: documento.valor_parcela ? formatCurrencyDisplay(documento.valor_parcela) : '',
      dataPrimeiroPagamento: documento.data_primeiro_pagamento ? dataDocumentoISO(documento.data_primeiro_pagamento) : '',
      diasAtraso: '',
      observacoes: ''
    });

    // Muda para aba manual para revisão
    setActiveTab('manual');

    toast({
      title: 'Dados extraídos!',
      description: 'Confira as parcelas e o credor antes de salvar. Telefone e dias de atraso vêm do arquivo SFTP quando disponíveis.',
    });

    // Completa telefone (somente se houver um único) e dias de atraso pelo arquivo SFTP.
    const cpfDoc = (documento.cliente_cpf || '').replace(/\D/g, '');
    if (cpfDoc.length === 11) {
      supabase.rpc('novo_acordo_dados_sftp' as any, { p_cpf: cpfDoc }).then(({ data }) => {
        const d = data as any;
        if (!d?.encontrado) return;
        const tel = d.telefone ? String(d.telefone).replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '') : '';
        setForm(prev => ({ ...prev,
          clienteTelefone: prev.clienteTelefone || (tel ? formatPhone(tel) : ''),
        }));
        if (d.qtd_telefones > 1) toast({ title: 'Cliente com mais de um telefone', description: 'Preencha manualmente o telefone correto.' });
      });
    }
  };

  // Função para calcular e preencher automaticamente os valores das parcelas
  const calcularValoresParcelas = (valorTotalStr: string, parcelasStr: string) => {
    const valorTotal = parseCurrency(valorTotalStr);
    const numParcelas = parseInt(parcelasStr) || 0;
    
    if (valorTotal > 0 && numParcelas > 0) {
      const valorParcela = Math.round((valorTotal / numParcelas) * 100) / 100;
      const valorFormatado = formatCurrencyDisplay(valorParcela);
      
      setForm(prev => ({
        ...prev,
        valorPrimeiraParcela: valorFormatado,
        valorDemaisParcelas: valorFormatado
      }));
    }
  };

  // Handler para formatação em tempo real do valor total (com centavos)
  const handleCurrencyRealtime = (value: string, field: 'valorTotal') => {
    // Remove "R$ " e espaços iniciais
    let cleaned = value.replace(/^R\$\s*/, '');

    // Remove tudo exceto números e vírgula
    cleaned = cleaned.replace(/[^\d,]/g, '');

    // Permite apenas uma vírgula
    const parts = cleaned.split(',');
    if (parts.length > 2) {
      cleaned = parts[0] + ',' + parts.slice(1).join('');
    }

    // Limita a 2 casas decimais após a vírgula
    if (parts.length === 2 && parts[1].length > 2) {
      cleaned = parts[0] + ',' + parts[1].slice(0, 2);
    }

    // Formata a parte inteira com pontos de milhar
    if (parts[0]) {
      const intPart = parts[0].replace(/\D/g, '');
      const formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      cleaned = parts.length === 2 ? formatted + ',' + parts[1] : formatted;
    }

    // Adiciona "R$ " no início se tiver valor
    if (cleaned) {
      const novoValorTotal = 'R$ ' + cleaned;
      setForm(prev => ({
        ...prev,
        [field]: novoValorTotal
      }));
      // Calcular automaticamente os valores das parcelas
      calcularValoresParcelas(novoValorTotal, form.parcelas);
    } else {
      setForm(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  // Handler para número de parcelas com cálculo automático
  const descartarParcelasDocumento = () => {
    const rows = parcelasDocumento;
    parcelasOriginaisRef.current = [];
    setParcelasDocumento([]);
    setForm(prev => ({ ...prev,
      valorPrimeiraParcela: rows[0] ? formatCurrencyDisplay(rows[0].valor) : prev.valorPrimeiraParcela,
      valorDemaisParcelas: rows[1] ? formatCurrencyDisplay(rows[1].valor) : (rows[0] ? formatCurrencyDisplay(rows[0].valor) : prev.valorDemaisParcelas),
    }));
  };

  const handleParcelasChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 3);
    if (parcelasDocumento.length) {
      const n = Math.min(parseInt(value) || 0, 120);
      setForm(prev => ({ ...prev, parcelas: value }));
      if (n < 1) return;
      // Sempre deriva das parcelas importadas originais (ref), nunca da lista
      // já encurtada por um dígito intermediário (ex.: 12 → 1 → 10).
      const fonte = parcelasOriginaisRef.current.length ? parcelasOriginaisRef.current : parcelasDocumento;
      const rows = fonte.slice(0, n);
      while (rows.length < n) {
        const last = rows[rows.length - 1];
        const d = new Date(`${last.data_vencimento}T12:00:00`);
        const dia = d.getDate();
        d.setDate(1); d.setMonth(d.getMonth() + 1);
        d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
        rows.push({ ...last, data_vencimento: d.toISOString().slice(0, 10) });
      }
      setParcelasDocumento(rows);
      setForm(prev => ({ ...prev, parcelas: value, valorTotal: formatCurrencyDisplay(totalParcelasDocumento(rows)) }));
      return;
    }
    setForm(prev => ({
      ...prev,
      parcelas: value
    }));
    
    // Calcular automaticamente quando muda o número de parcelas
    if (value && form.valorTotal) {
      calcularValoresParcelas(form.valorTotal, value);
    }
  };

  // Handler para campos com centavos (parcelas) - aceita números e vírgula
  const handleCurrencyWithCentsChange = (value: string, field: 'valorPrimeiraParcela' | 'valorDemaisParcelas') => {
    // Remove tudo exceto números e vírgula
    let cleaned = value.replace(/[^\d,]/g, '');

    // Permite apenas uma vírgula
    const parts = cleaned.split(',');
    if (parts.length > 2) {
      cleaned = parts[0] + ',' + parts.slice(1).join('');
    }

    // Limita a 2 casas decimais após a vírgula
    if (parts.length === 2 && parts[1].length > 2) {
      cleaned = parts[0] + ',' + parts[1].slice(0, 2);
    }
    setForm({
      ...form,
      [field]: cleaned
    });
  };

  // Handler para formatar ao sair do campo (parcelas - com centavos)
  const handleCurrencyWithCentsBlur = (field: 'valorPrimeiraParcela' | 'valorDemaisParcelas') => {
    const value = form[field];

    // Converte "149,25" para número 149.25
    const normalized = value.replace(',', '.');
    const amount = parseFloat(normalized) || 0;
    if (amount > 0) {
      setForm({
        ...form,
        [field]: formatCurrencyDisplay(amount)
      });
    } else {
      setForm({
        ...form,
        [field]: ''
      });
    }
  };

  // Cálculo automático da comissão
  const calculo = useMemo(() => {
    const parcelas = parseInt(form.parcelas) || 0;
    const diasAtraso = parseInt(form.diasAtraso) || 0;
    const valorTotal = parseCurrency(form.valorTotal);
    const valorPrimeiraParcela = parseCurrency(form.valorPrimeiraParcela);
    const valorDemaisParcelas = parseCurrency(form.valorDemaisParcelas);
    if (parcelas <= 0 || diasAtraso < 0 || valorTotal <= 0 || !empresa) return null;

    if (parcelasDocumento.length) {
      const percentual = calcularPercentualComissaoMundoDaModa(diasAtraso);
      return {
        percentual, valorTotal: totalParcelasDocumento(parcelasDocumento),
        valorPrimeiraParcela: parcelasDocumento[0]?.valor ?? 0,
        valorDemaisParcelas: parcelasDocumento[1]?.valor ?? parcelasDocumento[0]?.valor ?? 0,
        comissaoPrimeiraParcela: Math.round((parcelasDocumento[0]?.valor ?? 0) * percentual) / 100,
        comissaoDemaisParcelas: Math.round((parcelasDocumento[1]?.valor ?? parcelasDocumento[0]?.valor ?? 0) * percentual) / 100,
        comissaoTotal: parcelasDocumento.reduce((sum, row) => sum + Math.round(row.valor * percentual) / 100, 0),
        usarValoresEspecificos: true as const,
      };
    }
    // Se valores das parcelas foram especificados, usa eles
    const usarValoresEspecificos = valorPrimeiraParcela > 0 && valorDemaisParcelas > 0;

    // NOVO MUNDO e UME: mesma tabela de comissão por faixa de atraso,
    // aplicada em TODAS as parcelas.
    const percentual = calcularPercentualComissaoMundoDaModa(diasAtraso);
    if (usarValoresEspecificos) {
      const comissaoPrimeira = valorPrimeiraParcela * (percentual / 100);
      const comissaoDemais = valorDemaisParcelas * (percentual / 100);
      const comissaoTotal = comissaoPrimeira + comissaoDemais * (parcelas - 1);
      return {
        percentual,
        valorTotal,
        valorPrimeiraParcela,
        valorDemaisParcelas,
        comissaoPrimeiraParcela: Math.round(comissaoPrimeira * 100) / 100,
        comissaoDemaisParcelas: Math.round(comissaoDemais * 100) / 100,
        comissaoTotal: Math.round(comissaoTotal * 100) / 100,
        usarValoresEspecificos: true as const
      };
    }
    const valorParcela = valorTotal / parcelas;
    const comissaoPorParcela = valorParcela * (percentual / 100);
    const comissaoTotal = comissaoPorParcela * parcelas;
    return {
      percentual,
      valorTotal,
      valorPrimeiraParcela: valorParcela,
      valorDemaisParcelas: valorParcela,
      comissaoPrimeiraParcela: Math.round(comissaoPorParcela * 100) / 100,
      comissaoDemaisParcelas: Math.round(comissaoPorParcela * 100) / 100,
      comissaoTotal: Math.round(comissaoTotal * 100) / 100,
      usarValoresEspecificos: false as const
    };
  }, [form.valorTotal, form.parcelas, form.diasAtraso, form.valorPrimeiraParcela, form.valorDemaisParcelas, empresa, parcelasDocumento]);

  // Validação da soma das parcelas
  const validacaoSomaParcelas = useMemo(() => {
    const numParcelas = parseInt(form.parcelas) || 0;
    const valorTotal = parseCurrency(form.valorTotal);
    const valorPrimeira = parseCurrency(form.valorPrimeiraParcela);
    const valorDemais = parseCurrency(form.valorDemaisParcelas);

    if (parcelasDocumento.length) {
      const somaParcelas = totalParcelasDocumento(parcelasDocumento);
      const diferenca = Math.abs(somaParcelas - valorTotal);
      return { valido: Math.round(diferenca * 100) === 0, diferenca, somaParcelas };
    }
    // Só valida se tiver mais de 1 parcela e valores preenchidos
    if (numParcelas <= 1 || valorPrimeira <= 0 || valorDemais <= 0) {
      return {
        valido: true,
        diferenca: 0,
        somaParcelas: 0
      };
    }

    // Soma = primeira + (demais × (parcelas - 1))
    const somaParcelas = valorPrimeira + valorDemais * (numParcelas - 1);
    const diferenca = Math.abs(somaParcelas - valorTotal);

    // Tolerância de R$ 0,01 para erros de arredondamento
    const valido = diferenca <= 0.01;
    return {
      valido,
      diferenca,
      somaParcelas
    };
  }, [form.parcelas, form.valorTotal, form.valorPrimeiraParcela, form.valorDemaisParcelas, parcelasDocumento]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!atrasoLivre && (atrasoSftp.isFetching || atrasoSftp.data == null || Number(form.diasAtraso) !== atrasoSftp.data)) {
      toast({ variant: 'destructive', title: 'Dias de atraso não confirmados', description: 'Aguarde a consulta da carteira. Se não houver informação, solicite ao administrador.' });
      return;
    }
    if (!empresa) {
      toast({
        variant: 'destructive',
        title: 'Empresa não selecionada',
        description: 'Selecione a empresa/credor do contrato (NOVO MUNDO, UME ou ODRES CRED).'
      });
      return;
    }
    if (!calculo) return;
    setIsLoading(true);
    try {
      const numParcelas = parseInt(form.parcelas);
      const valorPrimeiraParcela = parseCurrency(form.valorPrimeiraParcela);
      const valorDemaisParcelas = parseCurrency(form.valorDemaisParcelas);

      if (parcelasDocumento.length) {
        validarParcelasDocumento(parcelasDocumento, parseCurrency(form.valorTotal));
        if (numParcelas !== parcelasDocumento.length) throw new Error('Quantidade de parcelas divergente.');
        if (form.dataPrimeiroPagamento !== parcelasDocumento[0]?.data_vencimento) throw new Error('Confira o primeiro vencimento.');
      }
      // Validação condicional: se parcelas > 1, exige valores das parcelas
      if (numParcelas > 1 && !parcelasDocumento.length) {
        if (!form.valorPrimeiraParcela || valorPrimeiraParcela <= 0) {
          throw new Error('Valor da primeira parcela é obrigatório para acordos com mais de 1 parcela');
        }
        if (!form.valorDemaisParcelas || valorDemaisParcelas <= 0) {
          throw new Error('Valor das demais parcelas é obrigatório para acordos com mais de 1 parcela');
        }
        // Validação da soma das parcelas
        if (!validacaoSomaParcelas.valido) {
          throw new Error('A soma das parcelas não confere com o valor total do acordo');
        }
      }
      const validated = acordoSchema.parse({
        clienteNome: form.clienteNome.trim(),
        clienteCpf: form.clienteCpf.trim(),
        clienteTelefone: form.clienteTelefone.trim(),
        valorTotal: calculo.valorTotal,
        parcelas: numParcelas,
        valorPrimeiraParcela: valorPrimeiraParcela || undefined,
        valorDemaisParcelas: valorDemaisParcelas || undefined,
        dataPrimeiroPagamento: form.dataPrimeiroPagamento,
        diasAtraso: parseInt(form.diasAtraso),
        observacoes: form.observacoes.trim()
      });

      const telefoneAtual = validated.clienteTelefone.replace(/\D/g, '');
      if (telefoneConfirmado !== telefoneAtual) {
        setConfirmarTelefoneOpen(true);
        return;
      }

      // Criar acordo
      const {
        data: acordo,
        error: acordoError
      } = await supabase.from('acordos').insert({
        user_id: isAdmin ? (selectedUserId || user.id) : user.id,
        cliente_nome: validated.clienteNome,
        cliente_cpf: validated.clienteCpf || null,
        cliente_telefone: validated.clienteTelefone || null,
        valor_total: validated.valorTotal,
        parcelas: validated.parcelas,
        valor_parcela: calculo.valorDemaisParcelas,
        data_primeiro_pagamento: validated.dataPrimeiroPagamento,
        dias_atraso: validated.diasAtraso,
        percentual_comissao: calculo.percentual,
        comissao_total: calculo.comissaoTotal,
        observacoes: validated.observacoes,
        empresa: empresa,
        instancia_negociacao_id: instanciaNegociacaoId || null,
        telefone_confirmado_em: new Date().toISOString(),
        telefone_confirmado_por: user.id,
        termo_formalizacao_status: 'pendente',
        termo_meta_contato_id: metaOrigem?.contatoId ?? null,
        termo_meta_instancia_id: metaOrigem?.instanciaId ?? null,
      } as any).select().single();
      if (acordoError) throw new Error(acordoError.message || 'Falha ao criar acordo');

      // Gerar parcelas: comissão em todas as parcelas (NOVO MUNDO e UME)
      const parcelas = parcelasDocumento.length
        ? pagamentosDocumento(parcelasDocumento, calculo.percentual)
        : calculo.usarValoresEspecificos
        ? gerarParcelasMundoDaModa(new Date(validated.dataPrimeiroPagamento), validated.parcelas, calculo.valorDemaisParcelas, calculo.comissaoDemaisParcelas, calculo.valorPrimeiraParcela, calculo.comissaoPrimeiraParcela)
        : gerarParcelasMundoDaModa(new Date(validated.dataPrimeiroPagamento), validated.parcelas, calculo.valorDemaisParcelas, calculo.comissaoDemaisParcelas);
      const {
        error: parcelasError
      } = await supabase.from('pagamentos').insert(parcelas.map(p => ({
        acordo_id: acordo.id,
        numero_parcela: p.numero_parcela,
        data_prevista: p.data_prevista,
        valor_parcela: p.valor_parcela,
        comissao_parcela: p.comissao_parcela,
        status: p.status
      })));
      if (parcelasError) throw new Error(parcelasError.message || 'Falha ao criar parcelas');
      void invalidarRecebimentos(queryClient);
      const operadorEscolhido = operadores.find(o => o.id === selectedUserId);
      const operadorLabel = isAdmin && selectedUserId && selectedUserId !== user.id && operadorEscolhido
        ? ` — vinculado a ${operadorEscolhido.nome || operadorEscolhido.email || 'operador'}`
        : '';
      toast({
        title: 'Acordo criado!',
        description: `Acordo com ${validated.clienteNome} cadastrado com sucesso${operadorLabel}.`
      });
      setFormalizacao({ acordo: acordo as Tables<'acordos'>, pagamentos: parcelas.map((p, index) => ({
        acordo_id: acordo.id,
        comissao_parcela: p.comissao_parcela,
        criado_em: new Date().toISOString(),
        data_paga: null,
        data_prevista: p.data_prevista,
        id: `pendente-${index}`,
        numero_parcela: p.numero_parcela,
        status: p.status,
        valor_parcela: p.valor_parcela,
        ume_payment_id: null,
      })) });
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({
          variant: 'destructive',
          title: 'Dados inválidos',
          description: err.errors[0].message
        });
      } else if (err instanceof Error) {
        // Tratar erro do trigger de CPF duplicado
        const errorMessage = err.message;
        if (errorMessage.includes('Este CPF já possui acordo lançado por')) {
          setCpfDuplicateError(errorMessage);
          toast({
            variant: 'destructive',
            title: 'CPF já cadastrado',
            description: errorMessage,
          });
        } else if (errorMessage.includes('Este CPF já possui acordo')) {
          setCpfDuplicateError(errorMessage);
          toast({
            variant: 'destructive',
            title: 'CPF já cadastrado',
            description: errorMessage,
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Dados inválidos',
            description: errorMessage
          });
        }
      } else {
        toast({
          variant: 'destructive',
          title: 'Erro ao criar acordo',
          description: 'Tente novamente mais tarde.'
        });
      }
    } finally {
      setIsLoading(false);
    }
  };
  const avisoCredorCpf = useCredorPorCpf(form.clienteCpf, empresa, setEmpresa);
  return <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold">Novo Acordo</h1>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              PDF ou print
            </TabsTrigger>
            <TabsTrigger value="manual" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Preencher Manualmente
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ai" className="space-y-4">
            <ImageDataExtractor onDataExtracted={handleDataExtracted} />
          </TabsContent>

          <TabsContent value="manual" className="space-y-6">
            {totalDocumentoDivergente !== null && <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Documento importado com divergência de valor</AlertTitle>
              <AlertDescription>
                Total informado no documento: {formatarMoeda(totalDocumentoDivergente)}. Soma das parcelas importadas: {formatarMoeda(totalParcelasDocumento(parcelasDocumento))}.
                O acordo usa a soma das parcelas. Você pode continuar o lançamento e corrigir os valores manualmente.
              </AlertDescription>
            </Alert>}
            <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
              {isAdmin && (
                <Card className="border-primary/40">
                  <CardHeader>
                    <CardTitle>Operador responsável</CardTitle>
                    <CardDescription>Selecione o funcionário ao qual este acordo ficará vinculado</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um operador" />
                      </SelectTrigger>
                      <SelectContent>
                        {user && (
                          <SelectItem value={user.id}>
                            Eu mesmo{operadores.find(o => o.id === user.id)?.nome ? ` — ${operadores.find(o => o.id === user.id)?.nome}` : ''}
                          </SelectItem>
                        )}
                        {operadores
                          .filter(o => o.id !== user?.id)
                          .map(op => (
                            <SelectItem key={op.id} value={op.id}>
                              {op.nome || op.email || op.id}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              )}
              <Card>
            <CardHeader>
              <CardTitle>Dados do Cliente</CardTitle>
              <CardDescription>Informações do cliente do acordo</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="clienteNome">Nome do Cliente *</Label>
                <Input id="clienteNome" placeholder="Nome completo do cliente" value={form.clienteNome} onChange={handleNomeChange} required className={nomeError ? 'border-destructive' : ''} />
                {nomeError && <p className="text-sm text-destructive">{nomeError}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="clienteCpf">CPF *</Label>
                  <Input id="clienteCpf" placeholder="000.000.000-00" value={form.clienteCpf} onChange={async e => {
                  const formatted = formatCpf(e.target.value);
                  setForm({
                    ...form,
                    clienteCpf: formatted
                  });
                  if (cpfError) setCpfError('');
                  if (cpfDuplicateError) setCpfDuplicateError('');
                  if (cpfDuplicateWarning) setCpfDuplicateWarning('');
                  if (cpfQuebraInfo) setCpfQuebraInfo('');
                  
                  // Verificar CPF duplicado quando completo (11 dígitos)
                  if (isCpfCompleto(formatted)) {
                    setCheckingCpf(true);
                    try {
                      const { data: hasDuplicate, error } = await supabase.rpc('cpf_has_acordo', { p_cpf: formatted });
                      if (!error && hasDuplicate) {
                        // Verificar se o último acordo tem QUEBRA DE ACORDO
                        const { data: isQuebrado, error: quebraError } = await supabase.rpc('cpf_ultimo_acordo_quebrado', { p_cpf: formatted });

                        if (!quebraError && isQuebrado) {
                          // CPF tem quebra, permitir novo acordo
                          setCpfQuebraInfo('CPF possui acordo anterior com QUEBRA DE ACORDO. Novo acordo permitido.');
                          setCpfDuplicateError('');
                          setCpfDuplicateWarning('');
                        } else {
                          // Buscar nome do funcionário responsável pelo último acordo
                          const { data: nomeFuncionario } = await supabase.rpc('cpf_acordo_funcionario_nome' as any, { p_cpf: formatted });
                          const nome = nomeFuncionario || 'outro funcionário';
                          if (isAdmin || permiteCpfDuplicado) {
                            setCpfDuplicateWarning(`⚠️ Atenção: este CPF já possui acordo lançado por ${nome}. Você pode prosseguir, mas confirme se realmente é um novo acordo.`);
                            setCpfDuplicateError('');
                          } else {
                            setCpfDuplicateError(`Este CPF já possui acordo lançado por ${nome}. Apenas o administrador pode lançar acordos duplicados.`);
                            setCpfDuplicateWarning('');
                          }
                          setCpfQuebraInfo('');
                        }
                      }
                    } catch (err) {
                      console.error('Erro ao verificar CPF:', err);
                    } finally {
                      setCheckingCpf(false);
                    }
                  }
                }} onBlur={() => {
                  if (form.clienteCpf && !isCpfCompleto(form.clienteCpf)) {
                    setCpfError('CPF deve ter 11 dígitos');
                  }
                }} maxLength={14} required className={cpfError || cpfDuplicateError ? 'border-destructive' : cpfDuplicateWarning ? 'border-amber-500' : cpfQuebraInfo ? 'border-green-500' : ''} />
                  {cpfError && <p className="text-sm text-destructive">{cpfError}</p>}
                  {cpfDuplicateError && <p className="text-sm text-destructive">{cpfDuplicateError}</p>}
                  {cpfDuplicateWarning && <p className="text-sm text-amber-600 dark:text-amber-500 font-medium">{cpfDuplicateWarning}</p>}
                  {cpfQuebraInfo && <p className="text-sm text-green-600">{cpfQuebraInfo}</p>}
                  {checkingCpf && <p className="text-sm text-muted-foreground">Verificando CPF...</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="clienteTelefone">Telefone *</Label>
                  <Input id="clienteTelefone" placeholder="(00) 00000-0000" value={form.clienteTelefone} onChange={e => {
                  const formatted = formatPhone(e.target.value);
                  setForm({
                    ...form,
                    clienteTelefone: formatted
                  });
                  if (telefoneError) setTelefoneError('');
                }} onBlur={() => {
                  if (form.clienteTelefone && !isTelefoneCompleto(form.clienteTelefone)) {
                    setTelefoneError('Telefone deve ter 11 dígitos');
                  }
                }} maxLength={15} required className={telefoneError ? 'border-destructive' : ''} />
                  {telefoneError && <p className="text-sm text-destructive">{telefoneError}</p>}
                </div>
              </div>

              {/* Seletor de Empresa */}
              <div className="space-y-2">
                <Label>Empresa *</Label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Button type="button" variant={empresa === 'ume_novo_mundo' ? 'default' : 'outline'} className="flex-1" onClick={() => setEmpresa('ume_novo_mundo')}>
                    NOVO MUNDO
                  </Button>
                  <Button type="button" variant={empresa === 'mundo_da_moda' ? 'default' : 'outline'} className="flex-1" onClick={() => setEmpresa('mundo_da_moda')}>
                    UME
                  </Button>
                  <Button type="button" variant={empresa === 'odres_cred' ? 'default' : 'outline'} className="flex-1" onClick={() => setEmpresa('odres_cred')}>
                    ODRES CRED
                  </Button>
                </div>
                {!empresa && empresaSugerida && (
                  <p className="text-sm font-medium text-amber-600 dark:text-amber-500">
                    A IA sugeriu: {empresaSugerida}. Confira e selecione o credor manualmente.
                  </p>
                )}
                {avisoCredorCpf && (
                  <p className={`text-sm font-medium ${avisoCredorCpf.tom === 'ok' ? 'text-green-600' : avisoCredorCpf.tom === 'alerta' ? 'text-amber-600 dark:text-amber-500' : 'text-muted-foreground'}`}>
                    {avisoCredorCpf.texto}
                  </p>
                )}
                {!empresa && (
                  <p className="text-sm text-muted-foreground">
                    Selecione a empresa/credor do contrato para calcular a comissão.
                  </p>
                )}
              </div>

              {/* Seletor de Instância WhatsApp da negociação */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Instância WhatsApp da negociação</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      const next = !instanciasMinimizado;
                      setInstanciasMinimizado(next);
                      localStorage.setItem('novoAcordo:instanciasMinimizado', next ? '1' : '0');
                    }}
                  >
                    {instanciasMinimizado ? (
                      <><ChevronDown className="h-4 w-4 mr-1" /> Maximizar</>
                    ) : (
                      <><ChevronUp className="h-4 w-4 mr-1" /> Minimizar</>
                    )}
                  </Button>
                </div>
                {!instanciasMinimizado && (
                  instancias.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhuma instância cadastrada.</p>
                  ) : (
                    <div className="space-y-2">
                      <Input
                        placeholder="Pesquisar instância pelo nome ou telefone..."
                        value={instanciaBusca}
                        onChange={(e) => setInstanciaBusca(e.target.value)}
                        className="h-9"
                      />
                      <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
                        <Button
                          type="button"
                          variant={instanciaNegociacaoId === '' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setInstanciaNegociacaoId('')}
                        >
                          Não informar
                        </Button>
                        {instancias
                          .filter((inst) => {
                            const q = instanciaBusca.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              (inst.nome || '').toLowerCase().includes(q) ||
                              (inst.telefone || '').toLowerCase().includes(q)
                            );
                          })
                          .map((inst) => (
                            <Button
                              key={inst.id}
                              type="button"
                              variant={instanciaNegociacaoId === inst.id ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setInstanciaNegociacaoId(inst.id)}
                              className={!inst.ativo ? 'opacity-60' : ''}
                              title={inst.ativo ? 'Conectada' : 'Desconectada'}
                            >
                              <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${inst.ativo ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                              {inst.nome || inst.telefone || 'Instância'}
                            </Button>
                          ))}
                      </div>
                    </div>
                  )
                )}
                {instanciasMinimizado && instanciaNegociacaoId && (
                  <p className="text-xs text-muted-foreground">
                    Selecionada: {instancias.find(i => i.id === instanciaNegociacaoId)?.nome || instancias.find(i => i.id === instanciaNegociacaoId)?.telefone || 'Instância'}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dados do Acordo</CardTitle>
              <CardDescription>Preencha as informações do acordo</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="valorTotal">Valor Total do Acordo (R$) *</Label>
                <Input id="valorTotal" placeholder="Digite o valor (ex: 2094,96)" value={form.valorTotal} onChange={e => { if (parcelasDocumento.length) descartarParcelasDocumento(); handleCurrencyRealtime(e.target.value, 'valorTotal'); }} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="parcelas">Número de Parcelas *</Label>
                <Input id="parcelas" type="text" inputMode="numeric" min="1" max="120" placeholder="1" value={form.parcelas} onChange={handleParcelasChange} required />
              </div>

              {!parcelasDocumento.length && <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="valorPrimeiraParcela">
                    Valor da Primeira Parcela (R$) {parseInt(form.parcelas) !== 1 && '*'}
                  </Label>
                  <Input id="valorPrimeiraParcela" placeholder="Ex: 149,25" value={form.valorPrimeiraParcela} onChange={e => handleCurrencyWithCentsChange(e.target.value, 'valorPrimeiraParcela')} onBlur={() => handleCurrencyWithCentsBlur('valorPrimeiraParcela')} required={parseInt(form.parcelas) !== 1} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="valorDemaisParcelas">
                    Valor das Demais Parcelas (R$) {parseInt(form.parcelas) !== 1 && '*'}
                  </Label>
                  <Input id="valorDemaisParcelas" placeholder="Ex: 300,50" value={form.valorDemaisParcelas} onChange={e => handleCurrencyWithCentsChange(e.target.value, 'valorDemaisParcelas')} onBlur={() => handleCurrencyWithCentsBlur('valorDemaisParcelas')} required={parseInt(form.parcelas) !== 1} />
                </div>
              </div>}

              {parcelasDocumento.length > 0 && <Button type="button" variant="outline" size="sm" onClick={descartarParcelasDocumento}>Descartar parcelas importadas</Button>}
              {parcelasDocumento.length > 0 && <ParcelasDocumentoEditor rows={parcelasDocumento} onChange={rows => {
                setParcelasDocumento(rows);
                parcelasOriginaisRef.current = rows;
                setForm(current => ({ ...current,
                  valorTotal: formatCurrencyDisplay(totalParcelasDocumento(rows)),
                  parcelas: String(rows.length),
                  dataPrimeiroPagamento: rows[0]?.data_vencimento || '',
                }));
              }} />}
              {/* Alerta de validação da soma das parcelas */}
              {!validacaoSomaParcelas.valido && <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Valores não conferem</AlertTitle>
                  <AlertDescription>
                    A soma das parcelas ({formatarMoeda(validacaoSomaParcelas.somaParcelas)}) 
                    é diferente do valor total do acordo ({formatarMoeda(parseCurrency(form.valorTotal))}).
                    Diferença: {formatarMoeda(validacaoSomaParcelas.diferenca)}
                  </AlertDescription>
                </Alert>}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dataPrimeiroPagamento">Data do 1º Pagamento *</Label>
                  <Input id="dataPrimeiroPagamento" type="date" value={form.dataPrimeiroPagamento} onChange={e => {
                  const v = e.target.value;
                  setForm({ ...form, dataPrimeiroPagamento: v });
                  if (parcelasDocumento.length) {
                    setParcelasDocumento(rows => rows.map((r, i) => i === 0 ? { ...r, data_vencimento: v } : r));
                    parcelasOriginaisRef.current = parcelasOriginaisRef.current.map((r, i) => i === 0 ? { ...r, data_vencimento: v } : r);
                  }
                }} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="diasAtraso">Dias em Atraso *</Label>
                  <Input id="diasAtraso" type="number" min="0" placeholder="0" value={form.diasAtraso} disabled={!atrasoLivre} onChange={e => setForm({
                  ...form,
                  diasAtraso: e.target.value
                })} required />
                  {empresa === 'ume_novo_mundo' && <p className="text-xs text-muted-foreground">Novo Mundo: informe os dias de atraso para lançar, sem consulta obrigatória da carteira.</p>}
                  {!atrasoLivre && <p className="text-xs text-muted-foreground">{atrasoSftp.isFetching ? 'Consultando dias de atraso na carteira…' : atrasoSftp.data != null ? 'Preenchido pela carteira. Somente o administrador pode alterar.' : 'Sem atraso localizado. Solicite ao administrador para concluir o lançamento.'}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoes">Número que falou com o cliente *</Label>
                <Input id="observacoes" placeholder="Ex: (62) 99999-9999 ou ramal 1234" value={form.observacoes} onChange={e => setForm({
                ...form,
                observacoes: e.target.value
              })} maxLength={50} required />
              </div>

            </CardContent>
          </Card>

          {/* Preview do cálculo */}
          {calculo && isAdmin && <Card className="border-secondary/50 bg-secondary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-secondary">
                  <Calculator className="h-5 w-5" />
                  Cálculo da Comissão
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Valor da Primeira Parcela</p>
                    <p className="text-lg font-semibold">{formatarMoeda(calculo.valorPrimeiraParcela)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Valor das Demais Parcelas</p>
                    <p className="text-lg font-semibold">{formatarMoeda(calculo.valorDemaisParcelas)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Comissão Primeira Parcela</p>
                    <p className="text-lg font-semibold">{formatarMoeda(calculo.comissaoPrimeiraParcela)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Comissão Demais Parcelas</p>
                    <p className="text-lg font-semibold">{formatarMoeda(calculo.comissaoDemaisParcelas)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Faixa de Atraso</p>
                    <p className="text-lg font-semibold">{calculo.percentual}%</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Valor Total</p>
                    <p className="text-lg font-semibold">{formatarMoeda(calculo.valorTotal)}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-sm text-muted-foreground">Comissão Total</p>
                    <p className="text-xl font-bold text-secondary">{formatarMoeda(calculo.comissaoTotal)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>}

          {/* Preview da comissão do FUNCIONÁRIO — oculto: comissão visível apenas para admin */}
          {MOSTRAR_COMISSAO_FUNCIONARIO && calculo && !isAdmin && (() => {
            const diasAtraso = parseInt(form.diasAtraso) || 0;
            const percFunc = calcularPercentualComissaoFuncionario(diasAtraso);
            const parcelasNum = parseInt(form.parcelas) || 0;
            const comissaoPrimeira = calculo.valorPrimeiraParcela * (percFunc / 100);
            const comissaoDemais = calculo.valorDemaisParcelas * (percFunc / 100);
            const totalReceber = comissaoPrimeira + comissaoDemais * Math.max(0, parcelasNum - 1);
            return (
              <Card className="border-secondary/50 bg-secondary/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-secondary">
                    <Calculator className="h-5 w-5" />
                    Sua Comissão
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-muted-foreground">Faixa atual ({diasAtraso}d)</p>
                      <p className="text-lg font-semibold">{percFunc}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Você receberá com este acordo</p>
                      <p className="text-xl font-bold text-secondary">{formatarMoeda(totalReceber)}</p>
                    </div>
                  </div>

                  {parcelasNum > 1 && (
                    <div className="rounded-md border overflow-hidden">
                      <div className="bg-muted/30 px-3 py-2 text-sm font-medium">
                        Comissão por parcela paga
                      </div>
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left px-3 py-2 font-medium">Parcela</th>
                            <th className="text-right px-3 py-2 font-medium">Valor</th>
                            <th className="text-right px-3 py-2 font-medium">Você recebe</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="px-3 py-2">1ª parcela</td>
                            <td className="text-right px-3 py-2">{formatarMoeda(calculo.valorPrimeiraParcela)}</td>
                            <td className="text-right px-3 py-2 font-semibold text-secondary">{formatarMoeda(comissaoPrimeira)}</td>
                          </tr>
                          {parcelasNum > 1 && (
                            <tr>
                              <td className="px-3 py-2">Demais parcelas (×{parcelasNum - 1})</td>
                              <td className="text-right px-3 py-2">{formatarMoeda(calculo.valorDemaisParcelas)}</td>
                              <td className="text-right px-3 py-2 font-semibold text-secondary">{formatarMoeda(comissaoDemais)}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}



                  {isAdmin && (
                  <div className="rounded-md border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium">Dias em Atraso</th>
                          <th className="text-right px-3 py-2 font-medium">Comissão</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tabelaComissoesFuncionario.map((faixa) => {
                          const ativa = diasAtraso >= faixa.min && diasAtraso <= faixa.max;
                          const label = faixa.max >= 999999 ? `${faixa.min}+ dias` : `${faixa.min} – ${faixa.max} dias`;
                          return (
                            <tr key={faixa.min} className={ativa ? 'bg-secondary/10 font-semibold text-secondary' : ''}>
                              <td className="px-3 py-2">{label}</td>
                              <td className="text-right px-3 py-2">{faixa.percentual}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Valor estimado considerando o pagamento de todas as parcelas. A comissão é creditada conforme o cliente paga cada parcela.
                  </p>
                </CardContent>
              </Card>
            );
          })()}


          <div className="flex gap-4">
            <Button type="button" variant="outline" className="flex-1" onClick={() => navigate(-1)}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={isLoading || (!atrasoLivre && (atrasoSftp.isFetching || atrasoSftp.data == null)) || !calculo || !isCpfCompleto(form.clienteCpf) || !isTelefoneCompleto(form.clienteTelefone) || parseInt(form.parcelas) > 1 && (!form.valorPrimeiraParcela || !form.valorDemaisParcelas) || !validacaoSomaParcelas.valido || !!cpfDuplicateError}>
              {isLoading ? 'Salvando...' : 'Criar Acordo'}
            </Button>
          </div>
            </form>
            <ConfirmarTelefoneDialog
              open={confirmarTelefoneOpen}
              clienteNome={form.clienteNome}
              telefone={form.clienteTelefone}
              onCancel={() => setConfirmarTelefoneOpen(false)}
              onConfirm={() => {
                setTelefoneConfirmado(form.clienteTelefone.replace(/\D/g, ''));
                setConfirmarTelefoneOpen(false);
                window.setTimeout(() => formRef.current?.requestSubmit(), 0);
              }}
            />
            {formalizacao && (
              <FormalizarTermoDialog
                open
                acordo={formalizacao.acordo}
                pagamentos={formalizacao.pagamentos}
                metaOrigem={metaOrigem}
                onComplete={() => navigate(`/acordos/${formalizacao.acordo.id}`, { replace: true })}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>;
}