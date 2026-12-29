import { CopyCitationButton } from './CopyCitationButton';
import { mapSearchResult } from '../operations/operations-client';
import { safeSourceUrl } from './DecisionReader';
import { CitationChecks } from './CitationChecks';

export interface SavedCaseAuthority {
  id: string;
  savedAt: string;
  authority: unknown;
}

export function CaseAuthorities({ items }: { items: SavedCaseAuthority[] }) {
  return (
    <section
      id="julgados"
      aria-labelledby="case-authorities-title"
      className="surface rounded-2xl bg-white p-5 sm:p-6 space-y-4"
    >
      <h2 id="case-authorities-title" className="font-editorial text-xl font-bold text-ink">
        Julgados do caso
      </h2>
      <p className="text-sm text-muted">
        Fontes guardadas para consulta e seleção nos rascunhos. O vínculo não confirma, por si, a aplicação do julgado
        ao caso.
      </p>
      {items.length === 0 && (
        <p className="text-sm text-subtle">Nenhum julgado salvo. Use “Salvar no caso” no resultado escolhido.</p>
      )}
      {items.map((record) => {
        const item = mapSearchResult(record.authority);
        const sourceUrl = safeSourceUrl(item.sourceUrl);
        return (
          <article key={record.id} className="rounded-xl border border-line bg-surface-muted p-4 space-y-3 break-words">
            <div className="text-sm font-semibold text-ink">
              {item.court} · <span>{item.processNumber}</span>
            </div>
            <p className="text-xs text-muted">
              Relatoria: {item.relator} · Julgamento: {item.judgmentDate}
            </p>
            <p className="text-xs leading-relaxed text-ink-soft whitespace-pre-wrap">{item.ementa}</p>
            <CitationChecks identity={item.verificationStatus} />
            <p className="text-xs text-subtle">Salvo em {new Date(record.savedAt).toLocaleDateString('pt-BR')}</p>
            <div className="flex flex-wrap items-center gap-3">
              <CopyCitationButton item={item} />
              {sourceUrl && (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-accent-strong hover:underline"
                >
                  Abrir fonte
                </a>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
