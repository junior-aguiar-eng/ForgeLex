export function isCaseWorkspaceEnabled(value: string | undefined): boolean {
  return value === 'true';
}

export const CASE_WORKSPACE_ENABLED = isCaseWorkspaceEnabled(import.meta.env.VITE_FORGELEX_CASE_WORKSPACE_ENABLED);
export const SAVED_RESEARCH_ENABLED = import.meta.env.VITE_FORGELEX_SAVED_RESEARCH_ENABLED === 'true';
export const AGENTIC_WORKSPACE_ENABLED = import.meta.env.VITE_FORGELEX_AGENTIC_WORKSPACE_ENABLED === 'true';

/** Existe uma só Mesa: a integrada. Ela exige a Mesa agêntica e os casos ligados; sem as duas, o app não mostra Mesa. */
export function isDeskEnabled(casesEnabled: boolean, workEnabled: boolean): boolean {
  return casesEnabled && workEnabled;
}
export const DESK_ENABLED = isDeskEnabled(CASE_WORKSPACE_ENABLED, AGENTIC_WORKSPACE_ENABLED);

/** Nova casca da Mesa (U2): atalhos no estado vazio. Desligada por padrão; ligada só com `true` exato. */
export const DESK_SHELL_ENABLED = import.meta.env.VITE_FORGELEX_DESK_SHELL === 'true';

/**
 * Site público no modelo novo (V5A): a IA do cliente conectada ao ForgeLex por MCP, mais a Mesa. Texto e função saem na
 * mesma publicação; desligada por padrão (o texto atual é o escopo congelado) e ligada só com `true` exato.
 */
export const PUBLIC_MODEL_ENABLED = import.meta.env.VITE_FORGELEX_PUBLIC_MODEL === 'true';

/** Anexos no compositor da Mesa (U5): PDF, Word (.docx), TXT e MD, só o texto. Desligados por padrão; ligados só com `true` exato. */
export const ATTACHMENTS_ENABLED = import.meta.env.VITE_FORGELEX_ATTACHMENTS_ENABLED === 'true';

/** Chips de matéria no compositor da Mesa (U4): a Mesa sugere uma matéria por vez. Desligados por padrão. */
export const MATTER_CHIPS_ENABLED = import.meta.env.VITE_FORGELEX_MATTER_CHIPS_ENABLED === 'true';
/** Reconhecimento de texto (OCR) de PDF e imagem sem texto, no navegador (U6). Só vale com os anexos ligados; desligado por padrão. */
export const OCR_ENABLED = ATTACHMENTS_ENABLED && import.meta.env.VITE_FORGELEX_OCR_ENABLED === 'true';

/** Mesa jurídica 21.2.6. A ativação também exige o tema gelo e a Mesa integrada. */
export const LEGAL_DESK_ENABLED = DESK_ENABLED && import.meta.env.VITE_FORGELEX_LEGAL_DESK === 'true';
