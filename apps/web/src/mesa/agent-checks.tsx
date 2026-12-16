import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, FileText, Paperclip, Plus, Scale } from 'lucide-react';
import { SourceCard } from '../agentic-workspace/SideTable';
import { CitationChecks } from '../components/CitationChecks';
import { DocumentReaderDialog } from '../components/DocumentReaderDialog';
import type { DocumentSource } from '../documents/document-reader-model';
import { reviewCheckLabel, reviewSummary } from '../screens/draft-review/review-model';
import type { AgentSession } from '../screens/AgenticWorkspaceScreen';
import type { AgentPanelProps } from './AgentPanel';
import type { AgentDocument } from './agent-request';

export function AgentChecks({
  desk,
  documents,
  documentsError,
  session,
  source,
  selected,
  toggle,
}: {
  desk: AgentPanelProps;
  documents: AgentDocument[];
  documentsError: boolean;
  session: AgentSession;
  source?: { deliveryId: string; n?: number };
  selected: string[];
  toggle(id: string): void;
}) {
  const {
    selection: { matterId },
    details,
    piece,
    verifiedIds,
  } = desk;
  const pane = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState<DocumentSource>();
  const [reference, setReference] = useState(desk.referenceId);
  const [docId, setDocId] = useState(desk.documentId);
  const doc = documents.find((item) => item.id === docId);
  const version = details?.currentVersion;
  const citations = version?.citations ?? [];
  const citation = citations.find((item) => item.id === reference);
  const section = version?.sections.findIndex((item) => item.id === citation?.sectionId);
  const verified = citation && verifiedIds.includes(citation.id);
  const record =
    citation?.targetType === 'AUTHORITY'
      ? desk.authorities.find((value) => value.id === citation.targetId)?.authority
      : undefined;
  const linked = record
    ? `${record.court} · ${record.processNumber}\n${record.syllabus}`
    : citation?.targetType === 'FACT'
      ? desk.facts.find((item) => item.id === citation.targetId)?.statement
      : desk.evidence.find((item) => item.id === citation?.targetId)?.title;
  const review = details?.latestReviewRun;
  const stale = piece?.dirty || details?.reviewContextChanged || review?.draftVersionId !== version?.version.id;
  const titles = Object.fromEntries(documents.map((doc) => [doc.id, doc.title]));
  const currentResult = session.results.find((result) => result.delivery.id === source?.deliveryId);
  useLayoutEffect(() => {
    const element = pane.current;
    if (!element) return;
    element.scrollTop = 0;
    if (!reference && !docId && currentResult) {
      const area = element.querySelector('[data-active-delivery]');
      const target = (source?.n && area?.querySelector(`[data-source-number="${source.n}"]`)) || area;
      target?.scrollIntoView({ block: 'nearest' });
    }
  }, [reference, docId, currentResult, source]);
  const close = () => {
    setReference(undefined);
    setDocId(undefined);
  };
  return (
    <div className="pane detail agent-checks" role="region" tabIndex={0} ref={pane} aria-label="Detalhes">
      {citation ? (
        <>
          <button className="link" onClick={() => desk.onReturnToText(section !== -1 ? section : undefined)}>
            <ArrowLeft />
            Voltar ao trecho
          </button>
          <h2>
            {citation.targetType === 'AUTHORITY'
              ? 'Fundamento jurídico'
              : citation.targetType === 'FACT'
                ? 'Fato do caso'
                : 'Prova do caso'}
          </h2>
          <p className="receipt">{linked || 'Referência indisponível nesta versão.'}</p>
          <h3>Trecho da peça</h3>
          <p>
            <mark>{citation.citationText}</mark>
          </p>
          {record && <CitationChecks />}
          {review?.checks
            .filter((check) => check.sectionId === citation.sectionId && check.targetId === citation.targetId)
            .map((check, index) => (
              <p key={index}>
                {check.message}{' '}
                {check.source?.sourceUrl?.startsWith('https://') && (
                  <a href={check.source.sourceUrl} target="_blank" rel="noreferrer">
                    Abrir fonte
                  </a>
                )}
              </p>
            ))}
          <button
            className="primary"
            disabled={desk.busy || (!linked && !verified)}
            onClick={() => desk.onVerify(citation.id, !verified)}
          >
            <Check />
            {verified ? 'Desfazer conferência' : 'Conferi o trecho'}
          </button>
          <button className="link" onClick={close}>
            Ver todas as referências
          </button>
        </>
      ) : doc && matterId ? (
        <>
          <button className="link" onClick={close}>
            <ArrowLeft />
            Voltar à conferência
          </button>
          <h2>{doc.title}</h2>
          <p>Documento guardado no caso</p>
          <button className="primary" onClick={() => setReading({ matterId, documentId: doc.id })}>
            <FileText />
            Abrir documento
          </button>
          <button className="item" onClick={() => toggle(doc.id)}>
            <Paperclip />
            {selected.includes(doc.id) ? 'Retirar do pedido' : 'Incluir no pedido'}
          </button>
        </>
      ) : (
        <>
          <h2>Conferência</h2>
          {citations.length > 0 && (
            <>
              <p>Confira o trecho da peça com a fonte indicada.</p>
              <div className="checks">
                {citations.map((item, index) => (
                  <button key={item.id} onClick={() => setReference(item.id)}>
                    <span className="number">
                      {verifiedIds.includes(item.id) ? <Check aria-label="Conferido" /> : index + 1}
                    </span>
                    <span>
                      {item.citationText}
                      <small>{version?.sections.find((section) => section.id === item.sectionId)?.title}</small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            </>
          )}
          {version && (
            <>
              <p role="status">
                {stale && review ? 'Há alterações desde a última conferência.' : reviewSummary(review)}
              </p>
              <button className="outline" disabled={desk.busy || piece?.dirty} onClick={desk.onReview}>
                Conferir versão salva
              </button>
              {piece?.dirty && <small>Salve as alterações para conferir esta versão.</small>}
              {!stale &&
                review?.checks.map((check, index) => (
                  <details key={index}>
                    <summary>
                      {reviewCheckLabel(check)} · {check.message}
                    </summary>
                    {check.targetType === 'DOCUMENT' &&
                      check.targetId &&
                      matterId &&
                      check.source?.documentVersionId && (
                        <button
                          className="link"
                          onClick={() =>
                            setReading({
                              matterId,
                              documentId: check.targetId!,
                              versionId: check.source!.documentVersionId,
                              anchorId: check.source!.anchorId,
                            })
                          }
                        >
                          Abrir documento
                        </button>
                      )}
                    {check.source?.sourceUrl?.startsWith('https://') && (
                      <a href={check.source.sourceUrl} target="_blank" rel="noreferrer">
                        Abrir fonte
                      </a>
                    )}
                    {check.sectionId && (
                      <button
                        className="link"
                        onClick={() =>
                          desk.onReturnToText(version.sections.findIndex((item) => item.id === check.sectionId))
                        }
                      >
                        Ir ao trecho
                      </button>
                    )}
                  </details>
                ))}
            </>
          )}
          {session.results.map(({ delivery, view }) => (
            <div key={delivery.id} data-active-delivery={delivery.id === source?.deliveryId ? '' : undefined}>
              <h3>{view.title}</h3>
              {view.pending.map((point, index) => (
                <p className="receipt" key={index}>
                  {point}
                </p>
              ))}
              {view.sources.length ? (
                <ul>
                  {view.sources.map((item) => (
                    <SourceCard
                      key={item.id}
                      source={item}
                      active={source?.deliveryId === delivery.id && source?.n === item.n}
                      matterId={session.run?.matterId ?? null}
                      titles={titles}
                      onRead={setReading}
                    />
                  ))}
                </ul>
              ) : (
                <small>Este resultado não cita fontes.</small>
              )}
            </div>
          ))}
          {matterId && (
            <>
              <h3>Documentos do caso</h3>
              {documentsError && <button onClick={desk.onRefresh}>Falha ao carregar. Tentar novamente</button>}
              {details?.documentReferences?.map(({ reference, documentTitle, available, anchor }, index) => (
                <button
                  className="item"
                  key={index}
                  disabled={!available}
                  onClick={() =>
                    setReading({
                      matterId,
                      documentId: reference.itemId,
                      versionId: reference.documentVersionId,
                      anchorId: reference.anchorId,
                    })
                  }
                >
                  <FileText />
                  <span>
                    {documentTitle || 'Documento da peça'}
                    <small>{available ? anchor?.text || reference.citationText : 'Indisponível'}</small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
              {documents.map((doc) => (
                <button className="item" key={doc.id} onClick={() => setDocId(doc.id)}>
                  <FileText />
                  {doc.title}
                  <ChevronRight />
                </button>
              ))}
              {desk.onAddDocument && (
                <button className="link" onClick={desk.onAddDocument}>
                  <Plus />
                  Guardar texto
                </button>
              )}
              {desk.authorities.length > 0 && <h3>Fundamento jurídico</h3>}
              {desk.authorities.map(({ id, authority }) => (
                <details key={id}>
                  <summary>
                    <Scale className="inline" /> {authority.court} · {authority.processNumber}
                  </summary>
                  <p>{authority.syllabus}</p>
                  <CitationChecks />
                </details>
              ))}
            </>
          )}
          {!matterId && !session.results.length && (
            <p>As fontes aparecerão aqui quando houver referências na resposta ou na peça.</p>
          )}
          <small>Confirme a pertinência jurídica e o teor das citações antes de usar a peça.</small>
        </>
      )}
      {desk.active && reading && (
        <DocumentReaderDialog token="" source={reading} onClose={() => setReading(undefined)} />
      )}
    </div>
  );
}
