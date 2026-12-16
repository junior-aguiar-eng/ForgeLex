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
        <button className="pill" onClick={props.onVersions}>
          {version ? 'v' + version : 'Minuta'}
        </button>
      </div>
      {focus && (
        <button className="link" onClick={props.onAgent}>
          <Sparkles />
          Agente
        </button>
      )}
      <div className={'saved' + (dirty ? ' pending' : '')} role="status">
        {dirty || busy ? <Clock3 /> : <CheckCheck />}
        {busy ? 'Aguarde' : dirty ? 'Não salva' : version ? 'Salvo' : props.inCase ? 'Nova peça' : 'Livre'}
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
      <IconButton label="Exibição e acessibilidade" onClick={props.onSettings}>
        <Settings2 />
      </IconButton>
    </header>
  );
}
