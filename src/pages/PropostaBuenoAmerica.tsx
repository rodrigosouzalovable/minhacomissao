import { useEffect } from "react";
import {
  Scale, Gavel, FileText, Handshake, MessageCircle, Mail, Phone, Download,
  ShieldCheck, BarChart3, Smartphone, ClipboardList, CheckCircle2, Building2,
  Users, TrendingUp, Award, Clock,
} from "lucide-react";
import logoSR from "@/assets/logo-souza-ribeiro.png";
import logoUme from "@/assets/logo-ume.png";
import logoNM from "@/assets/logo-novo-mundo.png";
import odresAsset from "@/assets/logo-odres-cred.png.asset.json";
import villaggioAsset from "@/assets/residencial-villaggio-amazonas.png.asset.json";

const navy = "bg-[hsl(var(--proposta-navy))]";
const gold = "text-[hsl(var(--proposta-gold))]";
const serif = { fontFamily: "'Playfair Display', Georgia, serif" };

const WHATS = "https://wa.me/5562996799697?text=" +
  encodeURIComponent("Olá, Dr. Luiz Carlos. Recebi a proposta de cobrança para o Residencial Bueno América 228 e gostaria de conversar.");

const servicos = [
  { icon: Scale, titulo: "Assessoria jurídica", valor: "2 salários mínimos", sufixo: "por mês",
    texto: "Orientação jurídica contínua ao condomínio e ao síndico: pareceres, análise de contratos, assembleias, convenção e regimento interno." },
  { icon: Handshake, titulo: "Cobrança extrajudicial", valor: "20%", sufixo: "de honorários",
    texto: "Sobre o valor do débito em aberto da unidade. Notificação, negociação e formalização de acordos com acompanhamento até a quitação." },
  { icon: Gavel, titulo: "Cobrança judicial", valor: "20%", sufixo: "cobrados do devedor",
    texto: "Ajuizamento e acompanhamento das ações de cobrança das taxas condominiais, com honorários de 20% cobrados do devedor." },
];

const etapas = [
  { icon: ClipboardList, t: "Levantamento", d: "O condomínio envia a relação de unidades inadimplentes e os valores em aberto." },
  { icon: MessageCircle, t: "Notificação e negociação", d: "Contato com cada condômino por WhatsApp, telefone e notificação formal." },
  { icon: FileText, t: "Acordo e acompanhamento", d: "Termo de acordo assinado, lembretes de vencimento e controle de cada parcela." },
  { icon: Gavel, t: "Via judicial", d: "Sem acordo, ajuizamos a ação de cobrança e acompanhamos até o recebimento." },
];

const diferenciais = [
  { icon: Smartphone, t: "Atendimento digital", d: "WhatsApp oficial e portal de negociação online para o condômino." },
  { icon: BarChart3, t: "Relatórios ao síndico", d: "Prestação de contas periódica: acordos, pagamentos e andamento das ações." },
  { icon: ShieldCheck, t: "Transparência", d: "Repasse dos valores recebidos e registro de toda a negociação." },
  { icon: Building2, t: "Foco em condomínios", d: "Abordagem cordial que preserva a boa convivência entre os moradores." },
];

const clientes = [
  { nome: "Odres Cred", seg: "Crédito e financiamento de aparelhos", img: odresAsset.url, claro: true },
  { nome: "UME", seg: "Crédito ao consumidor no varejo", img: logoUme },
  { nome: "Novo Mundo", seg: "Rede varejista de móveis e eletro", img: logoNM },
  { nome: "Residencial Villaggio Amazonas", seg: "Condomínio residencial", img: villaggioAsset.url, foto: true },
];

const numeros = [
  { icon: Users, v: "+5.500", d: "acordos firmados com devedores" },
  { icon: TrendingUp, v: "+R$ 7,8 mi", d: "em débitos negociados" },
  { icon: Award, v: "4", d: "grandes carteiras atendidas" },
  { icon: Clock, v: "Seg a sáb", d: "atendimento ao devedor" },
];

const incluso = [
  "Notificação extrajudicial formal a cada unidade inadimplente",
  "Atendimento ao condômino por WhatsApp oficial, telefone e e-mail",
  "Termo de acordo assinado e controle de cada parcela",
  "Lembretes automáticos antes do vencimento das parcelas",
  "Relatório mensal ao síndico com acordos, pagamentos e ações",
  "Ajuizamento e acompanhamento processual quando necessário",
  "Orientação em assembleias, convenção e regimento interno",
  "Atenção à LGPD e à boa convivência entre os moradores",
];

export default function PropostaBuenoAmerica() {
  useEffect(() => {
    document.title = "Proposta de Cobrança • Residencial Bueno América 228";
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600&display=swap";
    document.head.appendChild(l);
    return () => { document.head.removeChild(l); };
  }, []);

  const data = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

  return (
    <div className="min-h-screen bg-[hsl(var(--proposta-cream))] text-[hsl(var(--proposta-ink))]" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
      {/* Capa */}
      <header className={`${navy} text-[hsl(var(--proposta-cream))] relative overflow-hidden`}>
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-[hsl(var(--proposta-gold)/0.25)]" />
        <div className="absolute -right-10 top-40 h-64 w-64 rounded-full border border-[hsl(var(--proposta-gold)/0.15)]" />
        <div className="relative mx-auto max-w-5xl px-6 py-16 md:py-24">
          <img src={logoSR} alt="Souza e Ribeiro Advocacia e Cobrança" className="h-14 md:h-20 w-auto brightness-0 invert" />
          <h1 className="mt-6 text-4xl md:text-6xl font-bold leading-tight" style={serif}>
            Proposta de Serviços<br />Jurídicos e de Cobrança
          </h1>
          <div className="mt-8 h-px w-24 bg-[hsl(var(--proposta-gold))]" />
          <p className="mt-8 text-lg opacity-90">Preparada para</p>
          <p className="text-2xl md:text-3xl font-semibold" style={serif}>Residencial Bueno América 228</p>
          <p className="mt-1 text-sm opacity-75">CNPJ 28.417.706/0001-72 • Aos cuidados do(a) Síndico(a)</p>
          <p className="mt-6 text-sm opacity-60">Goiânia, {data}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href="/proposta-residencial-bueno-america-228.pdf" download
              className="inline-flex items-center gap-2 rounded-full bg-[hsl(var(--proposta-gold))] px-6 py-3 font-semibold text-[hsl(var(--proposta-navy))] hover:opacity-90 transition">
              <Download className="h-4 w-4" /> Baixar PDF
            </a>
            <a href={WHATS} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--proposta-gold)/0.6)] px-6 py-3 font-semibold hover:bg-[hsl(var(--proposta-gold)/0.1)] transition">
              <MessageCircle className="h-4 w-4" /> Falar com o advogado
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        {/* Quem somos */}
        <section className="py-16 grid md:grid-cols-[1fr_2fr] gap-8">
          <div>
            <p className={`text-xs uppercase tracking-[0.3em] ${gold}`}>Quem somos</p>
            <h2 className="mt-3 text-3xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>Experiência em recuperação de crédito</h2>
          </div>
          <div className="space-y-4 leading-relaxed">
            <p>A <strong>Souza e Ribeiro Sociedade de Advogados</strong> atua na recuperação de crédito e na assessoria jurídica a empresas e condomínios, unindo atuação jurídica sólida a uma estrutura de cobrança moderna.</p>
            <p>Contamos com equipe dedicada de negociação, canais oficiais de WhatsApp, portal de negociação online e sistema próprio de acompanhamento de acordos — o que garante agilidade, controle de cada parcela e mais recebimentos para o condomínio.</p>
          </div>
        </section>

        {/* Números */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-8">
          {numeros.map((n) => (
            <div key={n.d} className="rounded-2xl bg-background p-6 text-center border border-[hsl(var(--proposta-gold)/0.25)]">
              <n.icon className={`mx-auto h-6 w-6 ${gold}`} />
              <p className="mt-3 text-2xl md:text-3xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>{n.v}</p>
              <p className="mt-1 text-xs opacity-70">{n.d}</p>
            </div>
          ))}
        </section>

        {/* Clientes */}
        <section className="py-12">
          <p className={`text-xs uppercase tracking-[0.3em] text-center ${gold}`}>Quem confia em nós</p>
          <h2 className="mt-3 text-center text-3xl md:text-4xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>Nossos clientes</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {clientes.map((c) => (
              <div key={c.nome} className="rounded-2xl bg-background overflow-hidden border border-[hsl(var(--proposta-gold)/0.25)] flex flex-col">
                <div className={`h-40 flex items-center justify-center ${c.foto ? "" : ("claro" in c ? "bg-[hsl(var(--proposta-cream))]" : navy) + " p-6"}`}>
                  <img src={c.img} alt={c.nome} className={c.foto ? "h-full w-full object-cover" : "max-h-24 max-w-full object-contain"} loading="lazy" />
                </div>
                <div className="p-5">
                  <h3 className="font-bold text-[hsl(var(--proposta-navy))]" style={serif}>{c.nome}</h3>
                  <p className="text-sm opacity-70">{c.seg}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-6 max-w-2xl text-center text-sm opacity-70">Atuamos na recuperação de crédito de grandes carteiras do varejo e do crédito ao consumidor e na cobrança de taxas condominiais, como no Residencial Villaggio Amazonas.</p>
        </section>

        {/* Serviços */}
        <section className="py-12">
          <p className={`text-xs uppercase tracking-[0.3em] text-center ${gold}`}>Serviços e honorários</p>
          <h2 className="mt-3 text-center text-3xl md:text-4xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>O que propomos</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {servicos.map((s) => (
              <div key={s.titulo} className="rounded-2xl bg-background p-8 shadow-[0_20px_40px_-24px_hsl(var(--proposta-navy)/0.35)] border border-[hsl(var(--proposta-gold)/0.25)] flex flex-col">
                <div className={`h-12 w-12 rounded-full ${navy} flex items-center justify-center`}>
                  <s.icon className={`h-6 w-6 ${gold}`} />
                </div>
                <h3 className="mt-5 text-xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>{s.titulo}</h3>
                <p className="mt-4 text-4xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>{s.valor}</p>
                <p className={`text-sm font-medium ${gold}`}>{s.sufixo}</p>
                <p className="mt-4 text-sm leading-relaxed opacity-80">{s.texto}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs opacity-60">Salário mínimo nacional vigente na data de cada pagamento.</p>
        </section>

        {/* Como funciona */}
        <section className="py-16">
          <p className={`text-xs uppercase tracking-[0.3em] ${gold}`}>Como funciona</p>
          <h2 className="mt-3 text-3xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>Etapas da cobrança</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-4">
            {etapas.map((e, i) => (
              <li key={e.t} className="relative border-t-2 border-[hsl(var(--proposta-gold))] pt-5">
                <span className="text-5xl font-bold text-[hsl(var(--proposta-gold)/0.35)]" style={serif}>0{i + 1}</span>
                <h3 className="mt-2 font-semibold text-[hsl(var(--proposta-navy))] flex items-center gap-2"><e.icon className={`h-4 w-4 ${gold}`} />{e.t}</h3>
                <p className="mt-2 text-sm opacity-80">{e.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Incluso */}
        <section className="py-12">
          <p className={`text-xs uppercase tracking-[0.3em] ${gold}`}>O que está incluso</p>
          <h2 className="mt-3 text-3xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>Tudo o que o condomínio recebe</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {incluso.map((i) => (
              <li key={i} className="flex gap-3 rounded-xl bg-background p-4 border border-[hsl(var(--proposta-gold)/0.2)]">
                <CheckCircle2 className={`h-5 w-5 shrink-0 ${gold}`} /><span className="text-sm">{i}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Diferenciais */}
        <section className={`my-8 rounded-3xl ${navy} text-[hsl(var(--proposta-cream))] p-8 md:p-12`}>
          <h2 className="text-3xl font-bold" style={serif}>Por que a Souza e Ribeiro</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {diferenciais.map((d) => (
              <div key={d.t} className="flex gap-4">
                <CheckCircle2 className={`h-6 w-6 shrink-0 ${gold}`} />
                <div>
                  <h3 className="font-semibold">{d.t}</h3>
                  <p className="text-sm opacity-80">{d.d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Contato */}
        <section className="py-16 text-center">
          <p className={`text-xs uppercase tracking-[0.3em] ${gold}`}>Próximos passos</p>
          <h2 className="mt-3 text-3xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>Vamos começar?</h2>
          <p className="mx-auto mt-4 max-w-2xl opacity-80">Com o aceite da proposta, formalizamos o contrato de prestação de serviços e iniciamos imediatamente o levantamento das unidades em atraso.</p>
          <div className="mx-auto mt-10 max-w-xl rounded-2xl bg-background p-8 border border-[hsl(var(--proposta-gold)/0.3)]">
            <p className="text-xl font-bold text-[hsl(var(--proposta-navy))]" style={serif}>Dr. Luiz Carlos de Souza</p>
            <p className="text-sm opacity-70">Advogado responsável</p>
            <div className="mt-6 space-y-3 text-sm">
              <a href={WHATS} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 hover:underline"><Phone className={`h-4 w-4 ${gold}`} />(62) 99679-9697</a>
              <a href="mailto:luizcarlos_adv@terra.com.br" className="flex items-center justify-center gap-2 hover:underline"><Mail className={`h-4 w-4 ${gold}`} />luizcarlos_adv@terra.com.br</a>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${navy} text-[hsl(var(--proposta-cream)/0.75)] text-center text-xs py-8 px-6`}>
        <img src={logoSR} alt="Souza e Ribeiro" className="mx-auto mb-4 h-10 w-auto brightness-0 invert opacity-90" />
        Souza e Ribeiro Sociedade de Advogados • CNPJ 05.950.717/0001-18
      </footer>
    </div>
  );
}
