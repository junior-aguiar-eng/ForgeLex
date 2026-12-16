import { useState } from 'react';
import { FileCheck2 } from 'lucide-react';
import type { Delivery } from '../agentic-workspace/execution-model';
import type { AgentPanelProps } from './AgentPanel';
import { MesaDialog } from './controls';
import { mergeSuggestions, proposalChanges } from './draft';

type Decision = 'Aceitar' | 'Rejeitar' | 'Adiar';

export function Suggestions({ desk, delivery }: { desk: AgentPanelProps; delivery: Delivery }) {
  const [open, setOpen] = useState(false);
  const [decisions, setDecisions] = useState<Record<number, Decision>>({});
  const [dismissed, setDismissed] = useState(false);
  const { document, replacesVersionId } = delivery.delivery;
  const current = desk.details?.currentVersion;
  if (!document || !replacesVersionId || delivery.versionId || dismissed) return null;
  const blocked = !current || current.version.id !== replacesVersionId || desk.piece?.dirty;
  const changes = proposalChanges(current?.sections ?? [], document.sections);
  const accepted = changes.filter(({ index }) => decisions[index] === 'Aceitar').map(({ index }) => index);
  const ready = accepted.length > 0 && changes.every(({ index }) => !!decisions[index]);
  const merged = current && ready ? mergeSuggestions(current, document.sections, accepted) : undefined;
  return (
    <>
      <button className="outline" onClick={() => setOpen(true)}>
        <FileCheck2 />
        {blocked ? 'Ver proposta original' : 'Comparar sugestões'}
      </button>
      {open && (
        <MesaDialog title="Comparar sugestões" onClose={() => setOpen(false)}>
          {blocked ? (
            <>
              <p role="alert">A peça aberta não corresponde à base da proposta. O texto foi preservado.</p>
              {document.sections.map((s, i) => (
                <div key={i} className="diff">
                  <h3>{s.title}</h3>
                  <p>{s.content}</p>
                </div>
              ))}
            </>
          ) : (
            <>
              <p>
                {document.title} · v{current.version.versionNumber}. Somente os ajustes aceitos entram na nova versão.
              </p>
              {!changes.length && <p>Textos idênticos.</p>}
              {changes.map(({ index, before, after }) => (
                <div className="diff" key={index}>
                  <h3>{after?.title ?? before?.title}</h3>
                  {before && (
                    <del>
                      {before.title !== after?.title && before.title + '\n'}
                      {before.content}
                    </del>
                  )}
                  {after && <ins>{after.content}</ins>}
                  <div className="options" role="group" aria-label={'Ajuste ' + (index + 1)}>
                    {(['Aceitar', 'Rejeitar', 'Adiar'] as const).map((value) => (
                      <button
                        key={value}
                        aria-pressed={decisions[index] === value}
                        onClick={() => setDecisions((old) => ({ ...old, [index]: value }))}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="row">
                <button onClick={() => setDismissed(true)}>Descartar proposta</button>
                <button
                  className="primary"
                  disabled={!merged?.sections.length || desk.busy}
                  onClick={() => {
                    if (merged) {
                      desk.onApply(current.version.id, merged);
                      setOpen(false);
                    }
                  }}
                >
                  Aplicar e criar versão
                </button>
              </div>
              {Object.values(decisions).includes('Adiar') && <small>Ajustes adiados ficam fora da nova versão.</small>}
            </>
          )}
        </MesaDialog>
      )}
    </>
  );
}
