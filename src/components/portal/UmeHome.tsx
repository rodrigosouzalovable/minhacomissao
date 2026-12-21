import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PortalShell } from './PortalShell';
import { ESCOPO_PRINCIPAL } from '@/lib/portalEscopo';
import { validPortalCpf } from '@/lib/portalNegotiation';
import { useContatoPortal } from '@/hooks/useContatoPortal';
import umeLogo from '@/assets/ume-portal-white.png';
import heroFoto from '@/assets/ume-mulher-recorte.webp.asset.json';

const numeros = [
  ['até 10x', 'parcelas para caber no seu bolso'],
  ['à vista', 'condição conforme os dias de atraso'],
  ['PIX', 'no WhatsApp, sem ir a uma loja'],
  ['crédito', 'reativado para novas compras ao quitar'],
];
const passos = [
  ['01', 'Consulte seu CPF', 'Veja na hora o que está em aberto na sua carteira UME.'],
  ['02', 'Escolha a condição', 'Confira o valor à vista ou parcelado em até 10x, conforme sua faixa de atraso.'],
  ['03', 'Pague e volte a comprar', 'Pague pelo PIX que chega no WhatsApp. Com a 1ª parcela paga, seu nome sai do Serasa/SPC. Ao quitar, você volta a ter crédito na UME.'],
];
const beneficios = [
  ['Crédito reativado', 'Depois de quitar o acordo, você volta a poder fazer novas compras com a UME.'],
  ['Nome fora do Serasa/SPC', 'A restrição é retirada depois que você paga a 1ª parcela do acordo.'],
  ['À vista conforme seu atraso', 'A partir de 181 dias de atraso, pague à vista pelo principal, sem o acréscimo de 6%.'],
  ['Parcelado em até 10x', 'Escolha o número de parcelas e a data do 1º pagamento.'],
  ['PIX na hora', 'O PIX chega pelo WhatsApp oficial. Não precisa ir a uma loja.'],
];
const faqs = [
  ['Quais dívidas posso consultar?', 'O portal reúne consultas da UME atendidas pela Souza e Ribeiro Advogados.'],
  ['Quais são as condições?', 'Até 10 parcelas: até 30 dias de atraso, valor atualizado; de 31 a 60 dias, tabela padrão; de 61 a 180 dias, principal +10%; a partir de 181 dias, principal +6% no parcelamento e principal puro à vista. As condições dependem da elegibilidade e da validação oficial da UME.'],
  ['Já tenho um acordo. Ele aparece na consulta?', 'Sim. Os acordos disponíveis aparecem com suas parcelas e situação de pagamento. Para informações ou alterações, fale com a equipe pelo canal oficial.'],
  ['Volto a ter crédito na UME?', 'Sim. Depois que o acordo é quitado, seu crédito para novas compras na UME é reativado. Com a 1ª parcela paga, seu nome já sai do Serasa/SPC.'],
  ['Como recebo o PIX?', 'Ao confirmar o acordo, você recebe a confirmação e o PIX pelo WhatsApp oficial do escritório.'],
  ['Não encontrei minha dívida. O que fazer?', 'Entre em contato pelo canal oficial. Se a consulta estiver temporariamente indisponível, o portal informa essa situação: indisponibilidade não significa ausência de dívida.'],
];

export default function UmeHome() {
  const contato = useContatoPortal();
  const navigate = useNavigate();
  const [cpf, setCpf] = useState('');
  const [touched, setTouched] = useState(false);
  const digits = cpf.replace(/\D/g, '').slice(0, 11);
  const valid = validPortalCpf(digits);
  const changeCpf = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 11); setCpf(d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4')); };
  const erro = touched && digits.length > 0 && !valid;
  return <PortalShell home escopo={ESCOPO_PRINCIPAL}><main>
    <section className="ume-hero">
      <div className="ume-glow" aria-hidden="true" />
      <div className="ume-wrap relative">
        <div className="ume-hero-grid"><div>
        <p className="ume-tag ume-reveal">Portal de negociação · UME</p>
        <h1 className="ume-title ume-reveal">Regularize sua dívida UME em poucos minutos</h1>
        <p className="ume-lead ume-reveal">Consulte pelo CPF, escolha a condição e receba o PIX no WhatsApp. Atendimento da Souza e Ribeiro Advogados.</p>
        <form className="ume-form ume-reveal" onSubmit={e => { e.preventDefault(); setTouched(true); if (valid) navigate(`/consulta/ume/${digits}`); }}>
          <label htmlFor="cpf" className="sr-only">Seu CPF</label>
          <input id="cpf" inputMode="numeric" autoComplete="off" placeholder="Digite seu CPF" value={cpf} onChange={e => changeCpf(e.target.value)} onBlur={() => setTouched(true)} aria-invalid={erro} aria-describedby="cpf-status" className="ume-input" />
          <button type="submit" className="ume-pill ume-pill-primary" disabled={!valid}>Consultar dívidas<span className="ume-pill-icon"><ArrowRight className="w-4 h-4" /></span></button>
        </form>
        <p id="cpf-status" className={`ume-hint ${erro ? 'is-error' : ''}`}>{erro ? 'Confira o CPF informado antes de consultar.' : 'Consulte somente seu CPF ou de pessoa que autorizou a consulta.'}</p>
        <p className="ume-seal"><ShieldCheck className="w-4 h-4" />Escritório oficial de cobrança da UME · Dados protegidos</p>
        </div>
        <figure className="ume-hero-photo"><img src={heroFoto.url} alt="Cliente sorrindo com o crédito liberado no celular" loading="eager" fetchPriority="high" width={1067} height={1600} /></figure>
        </div>
        <div className="ume-stats">{numeros.map(([n, t]) => <div key={n} className="ume-stat"><span className="ume-mono ume-stat-n">{n}</span><span className="ume-stat-bar" /><span className="ume-stat-t">{t}</span></div>)}</div>
      </div>
    </section>
    <section id="como-funciona" className="ume-light"><div className="ume-wrap py-20">
      <p className="ume-tag text-center">Como funciona</p>
      <h2 className="ume-h2 text-center">Três passos para ficar em dia</h2>
      <div className="grid md:grid-cols-3 gap-5 mt-12">{passos.map(([n, t, d]) => <div key={n} className="ume-card"><span className="ume-mono ume-card-n">{n}</span><h3 className="text-xl font-medium mt-8">{t}</h3><p className="ume-muted mt-3 leading-relaxed">{d}</p></div>)}</div>
    </div></section>
    <section id="beneficios" className="ume-wrap py-20 scroll-mt-5">
      <p className="ume-tag">Por que negociar com a UME</p>
      <h2 className="ume-h2 max-w-2xl">Fique em dia e volte a comprar</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-12">{beneficios.map(([t, d], i) => <div key={t} className="ume-benefit"><span className="ume-mono ume-card-n">{String(i + 1).padStart(2, '0')}</span><h3 className="text-xl font-medium mt-6">{t}</h3><p className="ume-muted mt-3 leading-relaxed">{d}</p></div>)}</div>
    </section>
    <section id="quem-somos" className="ume-wrap py-20 grid md:grid-cols-[1fr_1.4fr] gap-10 items-start">
      <div><p className="ume-tag">Quem somos</p><h2 className="ume-h2">Souza e Ribeiro Advogados</h2><img src={umeLogo} alt="UME" className="ume-partner" /></div>
      <p className="ume-lead !mt-0">A Souza e Ribeiro Advogados é o escritório que atende a negociação de débitos da UME. Aqui você consulta as informações da sua carteira, escolhe a melhor condição e conversa com nossa equipe pelos canais oficiais.</p>
    </section>
    <section id="duvidas" className="ume-light"><div className="max-w-3xl mx-auto px-5 sm:px-8 py-20">
      <p className="ume-tag">Dúvidas frequentes</p><h2 className="ume-h2 mb-8">Tudo o que você precisa saber</h2>
      <Accordion type="single" collapsible>{faqs.map(([q, a], i) => <AccordionItem value={String(i)} key={q}><AccordionTrigger className="text-left text-base">{q}</AccordionTrigger><AccordionContent className="ume-muted leading-relaxed">{a}</AccordionContent></AccordionItem>)}</Accordion>
    </div></section>
    <a href={`https://wa.me/${contato.phone}`} target="_blank" rel="noopener noreferrer" className="ume-float ume-pill ume-pill-primary sm:hidden">Falar no WhatsApp<span className="ume-pill-icon"><ArrowRight className="w-4 h-4" /></span></a>
  </main></PortalShell>;
}
