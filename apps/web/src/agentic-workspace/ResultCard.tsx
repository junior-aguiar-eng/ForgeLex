import { useState } from 'react';
import { ChevronRight, FileCheck2 } from 'lucide-react';
import { deliveryPlainText, type PresentedDelivery } from './present-delivery';
import { editorLink, type Delivery, type Execution } from './execution-model';
import { CASE_WORKSPACE_ENABLED } from '../config/site-capabilities';
import { EvidenceReviewPanel } from './EvidenceReviewPanel';

const marker =
  'mx-0.5 inline-flex min-h-7 min-w-7 items-center justify-center rounded-full border border-cognac-400 bg-cognac-50 px-1.5 align-super text-xs font-semibold leading-none text-cognac-900 hover:bg-cognac-100';

/** The deliverable as the lawyer reads it: a text with numbered sources. Everything else lives in the side table. */
export function ResultCard({
  run,
  delivery,
  view,
  activeSource,
  onSource,
  onPending,
  onSources,
  onEditor,
  receipt,
  assistant,
  compact = false,
}: {
  run: Execution;
  delivery: Delivery;
  view: PresentedDelivery;
  activeSource: number | null;
  onSource: (n: number) => void;
  onPending: () => void;
  onSources: () => void;
  onEditor: (url: string) => void;
  receipt?: React.ReactNode;
  assistant?: React.ReactNode;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const link = CASE_WORKSPACE_ENABLED ? editorLink(run, delivery) : null;
  const proceduralChecks = (delivery.delivery.procedureAudit ?? []).flatMap((audit) => {
    const requirement = delivery.delivery.requirements.find(
      ({ id, verified }) => id === audit.requirementId && verified,
    );
    return requirement ? [{ audit, requirement }] : [];
  });
  const verifiedRequirements = proceduralChecks.length > 0 && (
    <details className="mt-3 text-sm text-stone-700">
      <summary className="cursor-pointer font-medium text-cognac-800">Requisitos processuais verificados</summary>
      <ul className="mt-2 space-y-3">
        {proceduralChecks.map(({ audit, requirement }) => (
          <li key={requirement.id}>
            <p>{requirement.statement}</p>
            {[...audit.norms, ...audit.documents].map(({ sourceId, quote }, index) => {
              const source = view.sources.find(({ id }) => id === sourceId);
              return (
                <blockquote key={index} className="mt-1 border-l border-stone-300 pl-3">
                  <p>{quote}</p>
                  {source && (
                    <button type="button" className="text-cognac-800 underline" onClick={() => onSource(source.n)}>
                      Fonte {source.n} · {source.label}
                    </button>
                  )}
                </blockquote>
              );
            })}
          </li>
        ))}
      </ul>
    </details>
  );
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(deliveryPlainText(view));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  if (assistant && delivery.delivery.document && (link || delivery.delivery.replacesVersionId)) {
    const proposal = delivery.delivery.replacesVersionId && !delivery.versionId;
    return (
      <article data-delivery-id={delivery.id} aria-label="Resultado do trabalho">
        {assistant}
        <p>
          {proposal
            ? 'Preparei sugestões para sua revisão. A peça continua como estava.'
            : delivery.draftId && delivery.versionId
              ? 'A minuta foi salva em Peças do caso. Use Salvar para guardar as próximas alterações.'
              : 'A minuta está nesta conversa. Use Salvar para guardá-la em Peças de um caso.'}
        </p>
        {view.pending.length > 0 && (
          <div className="checkcard">
            <div className="checkhead">
              <FileCheck2 />
              {view.pending.length} {view.pending.length === 1 ? 'ponto' : 'pontos'} a conferir
            </div>
            <div className="checks">
              {view.pending.map((point, index) => (
                <button type="button" key={index} onClick={onPending}>
                  <span className="number">{index + 1}</span>
                  <span>{point}</span>
                  <ChevronRight />
                </button>
              ))}
            </div>
          </div>
        )}
        {verifiedRequirements}
        <div className="msgfoot">
          {view.sources.length > 0 && (
            <button type="button" onClick={onSources}>
              Fontes ({view.sources.length})
            </button>
          )}
          {link && (
            <button type="button" onClick={() => onEditor(link)}>
              Abrir peça
            </button>
          )}
        </div>
        <details>
          <summary>Ver original</summary>
          <h3>{delivery.delivery.document.title}</h3>
          {delivery.delivery.document.sections.map((section, i) => (
            <div key={i}>
              <h3>{section.title}</h3>
              <p className="whitespace-pre-wrap">{section.content}</p>
            </div>
          ))}
        </details>
        {receipt && (
          <details>
            <summary>Recibo</summary>
            {receipt}
          </details>
        )}
      </article>
    );
  }
  if (compact && delivery.delivery.document && link)
    return (
      <article
        data-delivery-id={delivery.id}
        aria-label="Resultado do trabalho"
        className="rounded-xl border border-stone-200 bg-white p-4"
      >
        <p className="mb-2 text-sm text-stone-600">
          A peça está aberta ao lado. Você pode editar o texto ou pedir ajustes aqui.
        </p>
        <button
          type="button"
          onClick={() => onEditor(link)}
          className="text-left font-editorial text-lg text-cognac-900"
        >
          {delivery.delivery.document.title}
        </button>
        <div className="mt-3 flex flex-wrap gap-3 text-sm text-cognac-800">
          {view.sources.length > 0 && (
            <button type="button" onClick={onSources}>
              Fontes ({view.sources.length})
            </button>
          )}
          {view.pending.length > 0 && (
            <button type="button" onClick={onPending}>
              {view.pending.length} pontos a conferir
            </button>
          )}
        </div>
        {verifiedRequirements}
        {receipt && (
          <details className="mt-3 text-xs text-stone-500">
            <summary className="cursor-pointer">Recibo</summary>
            {receipt}
          </details>
        )}
      </article>
    );
  const cites = (numbers: number[]) =>
    numbers.map((n) => (
      <button
        key={n}
        type="button"
        aria-label={`Fonte ${n}`}
        aria-pressed={activeSource === n}
        className={marker + (activeSource === n ? ' bg-champagne-light' : '')}
        onClick={() => onSource(n)}
      >
        {n}
      </button>
    ));
  return (
    <article
      aria-label="Resultado do trabalho"
      data-delivery-id={delivery.id}
      className="space-y-5 rounded-2xl border border-champagne-border bg-white p-5 shadow-card sm:p-8"
    >
      {assistant}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="break-words font-editorial text-2xl text-stone-900">{view.title}</h2>
        {view.pending.length > 0 && (
          <button
            type="button"
            className="min-h-11 rounded-full border border-cognac-400 bg-cognac-50 px-4 text-sm font-medium text-cognac-900"
            onClick={onPending}
          >
            {view.pending.length} {view.pending.length === 1 ? 'ponto' : 'pontos'} a conferir
          </button>
        )}
      </div>
      <p className="text-sm text-stone-600">Preliminar: exige a sua revisão antes de qualquer uso.</p>
      {verifiedRequirements}
      <div className="space-y-4 break-words font-serif leading-8 text-stone-900">
        {view.blocks.map((block, i) =>
          block.kind === 'heading' ? (
            <h3 key={i} className="pt-2 font-sans text-xs font-semibold uppercase tracking-wide text-stone-600">
              {block.text}
            </h3>
          ) : (
            <p key={i} className="whitespace-pre-wrap">
              {block.tag && (
                <span className="mr-2 font-sans text-xs font-semibold uppercase text-stone-600">{block.tag}</span>
              )}
              {block.text}
              {cites(block.citations)}
            </p>
          ),
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-champagne-border-subtle pt-4">
        {link && (
          <a
            href={link}
            className="btn-primary inline-flex min-h-11 items-center"
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                e.preventDefault();
                onEditor(link);
              }
            }}
          >
            Editar minuta
          </a>
        )}
        <button type="button" className="btn-secondary min-h-11" onClick={() => void copy()}>
          {copied ? 'Texto copiado' : 'Copiar texto'}
        </button>
        {view.sources.length > 0 && (
          <button type="button" className="btn-secondary min-h-11" onClick={onSources}>
            Fontes ({view.sources.length})
          </button>
        )}
      </div>
      {receipt}
      {CASE_WORKSPACE_ENABLED &&
        run.matterId &&
        delivery.delivery.evidenceMatrix &&
        run.permissions?.reviewEvidence &&
        run.status === 'COMPLETED' &&
        !run.requiresReevaluation && (
          <EvidenceReviewPanel key={delivery.id} deliveryId={delivery.id} sources={view.sources} onSource={onSource} />
        )}
    </article>
  );
}
