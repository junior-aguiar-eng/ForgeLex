import { useEffect, useState, type ReactNode } from 'react';
import {
  Archive,
  BookMarked,
  BriefcaseBusiness,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  Clock3,
  Ellipsis,
  File,
  Files,
  FileText,
  FolderOpen,
  House,
  MessageSquare,
  PanelLeft,
  Plus,
  Scale,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import type { DeskSelection } from '../agentic-workspace/desk-selection';
import type { Matter } from '../desk/draft-studio-model';
import { useAuth } from '../auth/AuthContext';
import { ForgeMark } from '../components/BrandLogo';
import { IconButton } from './controls';
import { useCaseData } from './case-data';
import { CaseDialogs } from './case-dialogs';

export interface CaseNavigationProps {
  selection: DeskSelection;
  title: string;
  dirty: boolean;
  busy: boolean;
  revision: number;
  mobileActive: boolean;
  dialog: string | null;
  onDialog(dialog: string | null): void;
  onSelect(selection: DeskSelection, newTitle?: string): void;
  onRenamePiece(title: string): void;
  onMatterChange(matter: Matter | undefined): void;
  onPanel(tab: 'Agente' | 'Conferência' | 'Versões'): void;
  onCollapse(): void;
  onShowPiece(): void;
  onProfile(): void;
  onRefresh(): void;
  onDocumentSaved(caseTitle: string): void;
  onBind(matterId: string): void;
  onDocument(id: string): void;
}

export function CaseNavigation(props: CaseNavigationProps) {
  const { selection, revision, mobileActive, onMatterChange, onDialog: open, onSelect, onPanel } = props;
  const { matterId, executionId, draftId } = selection;
  const { account } = useAuth();
  const profile = account?.user.displayName || 'Minha conta';
  const data = useCaseData(matterId, executionId, revision, draftId);
  const { matter, pieces, docs, recent, sources } = data;
  const [expanded, setExpanded] = useState('Peças');
  useEffect(() => onMatterChange(matter), [matter, onMatterChange]);
  const chats = recent.filter((item) => (matterId ? item.matterId === matterId : item.executionId === executionId));
  const link = (Icon: LucideIcon, label: string) => (
    <button className="navlink" onClick={() => open(label)}>
      <Icon />
      {label}
    </button>
  );
  function group(Icon: LucideIcon, label: string, count: number, items: ReactNode) {
    const show = expanded === label;
    return (
      <div>
        <button className="navlink" aria-expanded={show} onClick={() => setExpanded(show ? '' : label)}>
          <Icon />
          {label}
          <span>{count}</span>
          {show ? <ChevronDown /> : <ChevronRight />}
        </button>
        {show && (
          <div className="tree">
            {items}
            {!count && !data.loading && !data.error && (
              <small>
                {label === 'Documentos'
                  ? matter
                    ? 'Guarde aqui o texto que deseja reutilizar neste caso.'
                    : 'Abra ou crie um caso para guardar documentos. Anexos do pedido ficam na conversa.'
                  : label === 'Peças'
                    ? 'Use Salvar na peça para guardar uma versão no caso.'
                    : label === 'Conversas'
                      ? 'Os pedidos enviados ficam em Recentes.'
                      : 'Sem fontes salvas neste caso.'}
              </small>
            )}
          </div>
        )}
      </div>
    );
  }
  const localPiece = !draftId && (selection.piece || selection.deliveryId || props.dirty);
  return (
    <>
      <div className="navigation" aria-label="Navegação" role={mobileActive ? 'main' : 'navigation'}>
        {mobileActive && <h1 className="sr">Trabalho</h1>}
        <div className="logo">
          <span className="wordmark">
            <ForgeMark />
            ForgeLex
          </span>
          <IconButton label="Recolher navegação" onClick={props.onCollapse}>
            <PanelLeft />
          </IconButton>
        </div>
        <button className="new" onClick={() => open('Novo trabalho')}>
          <Plus />
          Novo trabalho
          <ChevronDown />
        </button>
        <div className="navscroll">
          {link(House, 'Início')}
          {link(Clock3, 'Recentes')}
          {link(BriefcaseBusiness, 'Casos')}
          <div className="rule" />
          <div className="eyebrow">{matterId ? 'Caso aberto' : 'Trabalho atual'}</div>
          <button className="case" onClick={() => open('Casos')}>
            <FolderOpen />
            <span>
              {matter?.title || (matterId ? (data.loading ? 'Carregando…' : 'Caso indisponível') : 'Sem caso')}
            </span>
            <ChevronsUpDown />
          </button>
          {group(
            FileText,
            'Peças',
            pieces.length + Number(Boolean(localPiece)),
            <>
              {localPiece && (
                <button className="selected" aria-current="true" onClick={() => props.onShowPiece()}>
                  <FileText />
                  <span>
                    {props.title}
                    <small>Não salva no caso</small>
                  </span>
                </button>
              )}
              {pieces.map((piece) => {
                const current = draftId === piece.id;
                return (
                  <button
                    key={piece.id}
                    className={current ? 'selected' : ''}
                    aria-current={current}
                    onClick={() =>
                      current ? props.onShowPiece() : onSelect({ matterId, draftId: piece.id, piece: true })
                    }
                  >
                    <FileText />
                    {current ? props.title : piece.title}
                  </button>
                );
              })}
            </>,
          )}
          {group(
            Files,
            'Documentos',
            docs.length,
            <>
              {docs.map((doc) => (
                <button key={doc.id} onClick={() => props.onDocument(doc.id)}>
                  <File />
                  {doc.title}
                </button>
              ))}
              {matter && (
                <button onClick={() => open('Adicionar documento')}>
                  <Plus />
                  Guardar texto
                </button>
              )}
            </>,
          )}
          {group(
            MessageSquare,
            'Conversas',
            chats.length,
            chats.map((chat) => (
              <button
                key={chat.executionId}
                title={chat.title}
                onClick={() =>
                  chat.executionId === executionId
                    ? onPanel('Agente')
                    : onSelect({ matterId, executionId: chat.executionId })
                }
              >
                <MessageSquare />
                {chat.title.length > 30 ? chat.title.slice(0, 30) + '…' : chat.title}
              </button>
            )),
          )}
          {group(
            BookMarked,
            'Fontes',
            sources.length,
            sources.map(({ id, authority }) => (
              <button key={id} onClick={() => onPanel('Conferência')}>
                <Scale />
                {authority.court} · {authority.processNumber}
              </button>
            )),
          )}
          <button className="manage" onClick={() => open('Gerenciar trabalho')}>
            <Ellipsis />
            Gerenciar trabalho
          </button>
          {data.error && (
            <button title={data.error} onClick={props.onRefresh}>
              Falha ao carregar. Tentar de novo
            </button>
          )}
        </div>
        <div className="navbottom">
          {link(Archive, 'Arquivados')}
          {link(Trash2, 'Lixeira')}
          <div className="rule" />
          <button className="profile" onClick={props.onProfile}>
            <span className="avatar" aria-hidden="true">
              {profile[0]?.toUpperCase()}
            </span>
            <span>
              {profile}
              <small>Minha conta</small>
            </span>
            <CircleHelp />
          </button>
        </div>
      </div>
      {props.dialog && (
        <CaseDialogs
          key={JSON.stringify([matterId, draftId, executionId])}
          {...props}
          dialog={props.dialog}
          data={data}
        />
      )}
    </>
  );
}
