import React from 'react';
import { CircleDollarSign, ShieldCheck } from 'lucide-react';

const examples = [
  { title: 'Pesquisar jurisprudência', prompt: 'Pesquise jurisprudência dos tribunais disponíveis sobre [tema ou tese].', billing: 'Operação faturável: o custo é exibido pela conta antes da execução.', icon: CircleDollarSign },
  { title: 'Abrir uma decisão', prompt: 'Mostre no leitor a decisão selecionada e sua origem e fonte.', billing: 'Comando gratuito.', icon: ShieldCheck },
  { title: 'Conferir decisão', prompt: 'Confira a fonte da decisão selecionada.', billing: 'Comando gratuito.', icon: ShieldCheck },
];

export const FirstUseExamples: React.FC = () => <section className="surface-subtle space-y-5 p-6 sm:p-8" aria-labelledby="primeiro-uso-title"><div><p className="eyebrow">Primeiro uso</p><h2 id="primeiro-uso-title" className="mt-1 font-editorial text-2xl font-bold text-ink">Perguntas que o ForgeLex entende</h2></div><div className="grid gap-4 lg:grid-cols-3">{examples.map(({ title, prompt, billing, icon: Icon }) => <article key={title} className="rounded-xl border border-line-subtle bg-white p-4"><Icon className="h-5 w-5 text-accent-strong" aria-hidden="true" /><h3 className="mt-3 text-sm font-bold text-ink">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{prompt}</p><p className="mt-3 text-xs font-semibold text-ink-soft">{billing}</p></article>)}</div></section>;
