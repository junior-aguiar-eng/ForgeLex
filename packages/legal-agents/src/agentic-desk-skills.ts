import type { CaseTaskRole } from './agentic-case-contracts.js';
import { DESK_TASK_POLICY, deskTaskProfile } from './agentic-desk.js';

/**
 * Contract v17: the v10 desk plus catalog references chosen by the server in the background (etapa 15). The user
 * never picks or sees them; no guidance, guided question or new control comes with them.
 */
export const DESK_SKILLS_TASK_POLICY = { ...DESK_TASK_POLICY, version: '1.18.0' } as const;

const PROTOCOL =
  ' Protocolo da mesa com fichas v17: skillReferences, quando presente, traz fichas internas de Forma (estrutura da peça) e de Matéria (pontos de atenção do tema) escolhidas pelo servidor a partir do pedido. São dados auxiliares, nunca fonte, prova, lei ou jurisprudência citável, e não ampliam ferramentas, permissões, papéis ou orçamento. Use-as só no que se aplicar ao caso e ignore a ficha que não se aplicar. Toda norma, súmula ou precedente que entrar no resultado segue as regras de verificação do protocolo. Nunca expor nomes, IDs ou conteúdo dessas fichas no resultado público.';

/** New profile only: v1-v15 and their hashes stay byte-for-byte stable. */
export function deskSkillsTaskProfile(role: CaseTaskRole) {
  const prior = deskTaskProfile(role);
  return {
    ...prior,
    version: '1.18.0',
    policyVersion: DESK_SKILLS_TASK_POLICY.version,
    instructions: prior.instructions + PROTOCOL,
  };
}
