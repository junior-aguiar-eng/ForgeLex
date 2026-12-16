import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight, Search } from 'lucide-react';
import { requestApi } from '../api-client';
import { statusLabel, type DraftDetails, type DraftVersion, type EditableSection } from '../desk/draft-studio-model';
import { MesaDialog } from './controls';
import type { VersionContent } from './draft';
import { citationsChanged, compareSections, type SectionDiff } from './version-comparison';

export interface VersionsPanelProps {
  details: DraftDetails | null;
  sections: EditableSection[];
  dirty: boolean;
  busy: boolean;
  conflict?: boolean;
  onRestore(version: VersionContent): void;
  onSearch?(): void;
  onReturnToText?(): void;
  children?: ReactNode;
}

function Change({ before, after, linksChanged }: SectionDiff) {
  const renamed = before && after && before.title !== after.title;
  const changed = before?.content !== after?.content;
  return (
    <div className="diff">
      <h3>
        {renamed ? (
          <>
            <del>{before.title}</del>
            <ins>{after.title}</ins>
          </>
        ) : (
          (after?.title ?? before?.title)
        )}
      </h3>
      {changed && before && (
        <del>
          <span className="sr">Na versão salva: </span>
          {before.content || 'Seção vazia'}
        </del>
      )}
      {changed && after && (
        <ins>
          <span className="sr">Na edição: </span>
          {after.content || 'Seção vazia'}
        </ins>
      )}
      {linksChanged && <p>Os vínculos da seção mudaram.</p>}
    </div>
  );
}

function VersionDialog({
  details,
  version,
  compare,
  sections,
  busy,
  dirty,
  conflict,
  onClose,
  onRestore,
  onReturnToText,
}: VersionsPanelProps & { details: DraftDetails; version: DraftVersion; compare: boolean; onClose(): void }) {
  const [comparing, setComparing] = useState(compare);
  const [snapshot, setSnapshot] = useState<VersionContent>();
  const [error, setError] = useState(false);
  const { matterId, id } = details.draft;

  useEffect(() => {
    const controller = new AbortController();
    const path = `/api/v2/matters/${encodeURIComponent(matterId)}/drafts/${encodeURIComponent(id)}/versions/${encodeURIComponent(version.id)}`;
    void requestApi<VersionContent>(path, { cache: 'no-store', signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        if (result.version.id !== version.id) setError(true);
        else setSnapshot(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [id, matterId, version.id]);

  const changes = snapshot ? compareSections(snapshot.sections, sections) : [];
  const referencesChanged = snapshot && details.currentVersion && citationsChanged(snapshot, details.currentVersion);
  const canRestore = changes.length > 0 || referencesChanged;
  const blocked = busy || dirty || conflict || details.draft.status === 'ARCHIVED';
  return (
    <MesaDialog title={`Versão ${version.versionNumber}`} onClose={onClose}>
      <p>{details.draft.title} · Somente leitura</p>
      {error ? (
        <p role="alert">Não foi possível abrir esta versão. Feche e tente novamente.</p>
      ) : !snapshot ? (
        <p role="status">Carregando versão…</p>
      ) : (
        <>
          <button className="outline" onClick={() => setComparing(!comparing)}>
            {comparing ? 'Ver texto completo' : 'Comparar com a peça aberta'}
          </button>
          {comparing ? (
            <>
              {changes.map((change, index) => (
                <Change key={index} {...change} />
              ))}
              {!changes.length && <p>Textos idênticos.</p>}
              {referencesChanged && <p>As citações diferem das que constam na versão atual salva.</p>}
            </>
          ) : (
            snapshot.sections.map((section) => (
              <div className="diff" key={section.id}>
                <h3>{section.title}</h3>
                <p>{section.content}</p>
              </div>
            ))
          )}
          <button
            onClick={() => {
              onClose();
              onReturnToText?.();
            }}
          >
            <ArrowLeft />
            Voltar à versão atual
          </button>
          {canRestore && (
            <>
              <button
                className="primary"
                disabled={blocked}
                onClick={() => {
                  onRestore(snapshot);
                  onClose();
                }}
              >
                Recuperar para edição
              </button>
              <p>
                {blocked
                  ? 'Resolva a edição ou o pedido em andamento antes de recuperar outra versão.'
                  : 'A recuperação mantém o título atual. Confira o texto e use Salvar para criar uma nova versão.'}
              </p>
            </>
          )}
        </>
      )}
    </MesaDialog>
  );
}

export function VersionsPanel(props: VersionsPanelProps) {
  const { details, dirty, children, onSearch, conflict } = props;
  const current = details?.currentVersion?.version;
  const [selection, setSelection] = useState<{ id: string; base?: string; compare: boolean }>();
  const selected = selection && selection.base === current?.id && details?.versions.find((v) => v.id === selection.id);
  return (
    <div className="pane detail" tabIndex={0} role="region" aria-label="Versões da peça">
      <h2>Histórico da peça</h2>
      <p>
        {dirty && 'Há uma edição local ainda não salva. '}
        {details?.versions.length
          ? 'Abra uma versão para comparar com o texto em edição.'
          : 'A primeira versão aparecerá quando você salvar.'}
      </p>
      {children}
      {conflict && current && (
        <button className="outline" onClick={() => setSelection({ id: current.id, base: current.id, compare: true })}>
          Comparar com a versão atual
        </button>
      )}
      {details?.versions.map((version) => (
        <button
          className="item"
          key={version.id}
          onClick={() => setSelection({ id: version.id, base: current?.id, compare: false })}
        >
          <b className="pill">v{version.versionNumber}</b>
          <span>
            {statusLabel[version.status]}
            <small>
              {version.id === current?.id && 'Atual · '}
              {new Date(version.createdAt).toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
      {onSearch && (
        <button className="item" onClick={onSearch}>
          <Search />
          Procurar edição salva
        </button>
      )}
      {selected && details && (
        <VersionDialog
          key={selected.id}
          {...props}
          details={details}
          version={selected}
          compare={selection.compare}
          onClose={() => setSelection(undefined)}
        />
      )}
    </div>
  );
}
