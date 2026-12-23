import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const vazio = { titulo: '', preco: '', preco_original: '', permalink: '', link_afiliado: '', imagem: '' };
export function CadastroOfertaManual() {
  const [form, setForm] = useState(vazio);
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('alerta-promo', { body: {
        acao: 'cadastrar_oferta', titulo: form.titulo.trim(), preco: Number(form.preco),
        preco_original: form.preco_original ? Number(form.preco_original) : undefined,
        permalink: form.permalink.trim(), link_afiliado: form.link_afiliado.trim() || undefined, imagem: form.imagem.trim() || undefined,
      } });
      if (error) throw new Error('Não foi possível cadastrar. Confira os preços e use links HTTPS do Mercado Livre/meli.la; imagem somente mlstatic.com.');
      if (!data?.ok) throw new Error(data?.error || 'Não foi possível cadastrar a oferta');
      return data;
    },
    onSuccess: (data) => { setForm(vazio); qc.invalidateQueries({ queryKey: ['alerta-promo-produtos'] }); toast.success(data.status === 'pendente' ? 'Oferta cadastrada em Aguardando' : 'Oferta cadastrada em Aprovados'); },
    onError: (e: Error) => toast.error(e.message),
  });
  const campos = [
    ['titulo', 'Título da oferta', 'text', true], ['preco', 'Preço atual (R$)', 'number', true],
    ['preco_original', 'Preço original (R$, opcional)', 'number', false], ['permalink', 'Link do produto ou meli.la', 'url', true],
    ['link_afiliado', 'Link de afiliado (opcional)', 'url', false], ['imagem', 'Imagem do Mercado Livre (URL, opcional)', 'url', false],
  ] as const;
  return <Card><CardHeader><CardTitle>Cadastrar oferta manual</CardTitle><CardDescription>Cadastre sem depender da busca do Mercado Livre. Salvar não envia ao grupo; a oferta segue sua regra de aprovação. Use o link de afiliado gerado no Mercado Livre para rastrear a comissão.</CardDescription></CardHeader>
    <CardContent><form className="grid gap-4 md:grid-cols-2" onSubmit={e => { e.preventDefault(); if (!mutation.isPending) mutation.mutate(); }}>
      {campos.map(([key, label, type, required]) => <div className="space-y-2" key={key}><Label htmlFor={`oferta-${key}`}>{label}</Label><Input id={`oferta-${key}`} type={type} required={required} maxLength={key === 'titulo' ? 200 : 2000} min={type === 'number' ? '0.01' : undefined} step={type === 'number' ? '0.01' : undefined} disabled={mutation.isPending} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></div>)}
      <div className="md:col-span-2"><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Cadastrando…' : 'Cadastrar oferta'}</Button></div>
    </form></CardContent></Card>;
}