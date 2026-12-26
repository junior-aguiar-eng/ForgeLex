import {
  ArrowLeft,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  Menu,
  Save,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { IconButton } from './controls';

interface HeaderProps {
  name: string;
  title: string;
  version: number;
  dirty: boolean;
  busy: boolean;
  canSave: boolean;
  canExport: boolean;
  focus: boolean;
  narrow: boolean;
  inCase: boolean;
  hasPiece: boolean;
  onShowNav(): void;
  onBack(): void;
  onCases(): void;
  onManage(): void;
  onVersions(): void;
  onAgent(): void;
  onSave(): void;
  onExport(): void;
  onSettings(): void;
}

export function DeskHeader(props: HeaderProps) {
  const { name, title, dirty, busy, version, focus, narrow } = props;
  return (
    <header>
      <IconButton className={focus || narrow ? '' : 'tablet'} label="Mostrar navegação" onClick={props.onShowNav}>
        <Menu />
      </IconButton>
      <IconButton label="Voltar" onClick={props.onBack}>
        <ArrowLeft />
      </IconButton>
      <div className="crumb">
        <button title={name} onClick={props.onCases}>
          {name}
        </button>
        <ChevronRight />
        <button className="bold" title={title} onClick={props.onManage}>
          {title}
        </button>
        {props.hasPiece && (
          <button className="pill" onClick={props.onVersions}>
            {version ? 'v' + version : 'Minuta'}
          </button>
        )}
      </div>
      {focus && (
        <button className="link" onClick={props.onAgent}>
          <Sparkles />
          Agente
        </button>
      )}
      {props.hasPiece && (
        <>
          <div
            className={'saved' + (dirty ? ' pending' : '')}
            role="status"
            title={
              dirty
                ? 'Use Salvar para guardar as alterações em Peças.'
                : version
                  ? `Versão salva em ${name} → Peças`
                  : 'Use Salvar para escolher um caso.'
            }
          >
            {dirty || busy || !version ? <Clock3 /> : <CheckCheck />}
            {busy ? 'Aguarde' : dirty ? 'Não salva' : version ? 'Salva' : props.inCase ? 'Nova peça' : 'Sem salvar'}
          </div>
          <IconButton className="primary save" disabled={!props.canSave} label="Salvar" onClick={props.onSave}>
            <Save />
            <span>Salvar</span>
          </IconButton>
          <IconButton className="outline export" label="Exportar" onClick={props.onExport} disabled={!props.canExport}>
            <Download />
            <span>Exportar</span>
            <ChevronDown />
          </IconButton>
        </>
      )}
      <IconButton label="Exibição e acessibilidade" onClick={props.onSettings}>
        <Settings2 />
      </IconButton>
    </header>
  );
}
