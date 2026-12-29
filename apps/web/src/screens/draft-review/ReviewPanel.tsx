import {
  reviewSummary,
  groupReviewChecks,
  reviewCheckLabel,
  type DraftReviewRun,
  type DraftReviewFinding,
  type ReviewPoint,
} from './review-model';
export function ReviewPanel({
  latestRun,
  currentRun,
  findings,
  stale,
  onOpenPoint,
}: {
  latestRun?: DraftReviewRun;
  currentRun?: DraftReviewRun;
  findings: DraftReviewFinding[];
  stale: boolean;
  onOpenPoint?: (point: ReviewPoint) => void;
}) {
  const shown = latestRun ?? currentRun;
  const groups = groupReviewChecks(shown?.checks ?? []);
  const renderChecks = (checks: typeof groups.confirmed) =>
    checks.map((check, index) => (
      <div
        key={index}
        className={`rounded-xl border p-3 space-y-2 ${check.state === 'CONFIRMED' ? 'border-line-subtle bg-surface-muted' : 'border-amber-200 bg-amber-50'}`}
      >
        <p className="text-sm font-semibold text-ink">{reviewCheckLabel(check)}</p>
        <p className="text-sm text-ink-soft">{check.message}</p>
        {check.targetType === 'AUTHORITY' && (
          <p className="text-xs text-muted">
            {check.humanConfirmed ? 'Conferência humana registrada' : 'Conferência humana ainda não registrada'}
          </p>
        )}
        {onOpenPoint && (
          <button
            type="button"
            onClick={() =>
              onOpenPoint({
                check,
                finding: findings.find(
                  (f) => f.code === check.code && f.sectionId === check.sectionId && f.targetId === check.targetId,
                ),
              })
            }
            className="btn-secondary"
          >
            Ver ponto
          </button>
        )}
      </div>
    ));
  return (
    <section
      id={onOpenPoint ? 'conferencia' : undefined}
      aria-label="Conferência do rascunho"
      className="surface bg-white rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <h2 className="font-editorial text-xl font-bold text-ink">Conferência do rascunho</h2>
      <p role="status" className="text-sm text-ink-soft">
        {stale ? 'Há alterações. Confira novamente a versão salva.' : reviewSummary(latestRun)}
      </p>
      {shown && (
        <p className="text-xs text-muted">
          Conferência {shown.runNumber} · {new Date(shown.startedAt).toLocaleString('pt-BR')}
        </p>
      )}
      {latestRun && latestRun.state !== 'COMPLETE' && currentRun && (
        <p className="text-xs text-muted">
          A conferência anterior foi concluída, mas esta tentativa ainda não permite encaminhar à aprovação.
        </p>
      )}
      <p className="text-xs text-muted">
        Conferimos referências cadastradas, vínculos com fatos e provas e o preenchimento das seções. A pertinência
        jurídica e o teor das citações exigem leitura humana.
      </p>
      {shown?.state === 'COMPLETE' && (
        <p className="text-sm">Conferência automática concluída: {groups.attention.length} pontos de atenção.</p>
      )}
      {renderChecks(groups.attention)}
      {groups.confirmed.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">
            Verificações concluídas · {groups.confirmed.length}
          </summary>
          <div className="mt-3 space-y-3">{renderChecks(groups.confirmed)}</div>
        </details>
      )}
    </section>
  );
}
