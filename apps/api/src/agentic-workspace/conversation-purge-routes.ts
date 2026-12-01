import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { AuthAdapter } from '../auth/fastify-auth.js';
import type { ConversationPurgeService } from './conversation-purge-service.js';

/**
 * Códigos públicos fixos (revisão de segurança da etapa 14): o motivo interno (diário, driver) fica no log, nunca na
 * resposta.
 */
const publicErrors: Record<string, { status: number; message: string }> = {
  CONVERSATION_NOT_FOUND: { status: 404, message: 'Conversa não encontrada.' },
  CONVERSATION_HAS_CASE: { status: 409, message: 'Esta conversa pertence a um caso; exclua o caso.' },
  CONVERSATION_NOT_IN_TRASH: { status: 409, message: 'Exclua a conversa do histórico antes de excluí-la de vez.' },
  PURGE_RETENTION_HOLD: { status: 409, message: 'Esta conversa está sob retenção e não pode ser excluída agora.' },
  PURGE_AGENTIC_PENDING: { status: 409, message: 'Esta conversa ainda tem trabalho em andamento.' },
  PURGE_INFERENCE_PENDING: { status: 409, message: 'Esta conversa ainda tem trabalho em andamento.' },
  PURGE_CONFIRMATION_PENDING: {
    status: 503,
    message: 'A exclusão foi registrada e aguarda confirmação. Não é necessário excluir novamente.',
  },
};

/**
 * Exclusão definitiva de conversa sem caso, pela lixeira da Mesa (etapa 14). Só a sessão do site, nunca a IA
 * conectada por MCP; só o dono da conversa; e só depois de ela estar em "Conversas excluídas".
 */
export function registerConversationPurgeRoute(
  app: FastifyInstance,
  auth: AuthAdapter,
  purge: ConversationPurgeService | undefined,
): void {
  app.post(
    '/api/agentic/executions/:id/purge',
    { preHandler: auth.createPreHandler(['research:read']) },
    async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (request.principal.authMethod !== 'session') return reply.code(403).send({ error: 'SESSION_REQUIRED' });
      const params = z
        .object({ id: z.string().min(1).max(200) })
        .strict()
        .safeParse(request.params);
      // O corpo confirma a intenção: um POST sem ele não apaga nada.
      const body = z
        .object({ confirm: z.literal(true) })
        .strict()
        .safeParse(request.body);
      if (!params.success || !body.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
      if (!purge)
        return reply.code(503).send({
          error: 'MATTER_PURGE_JOURNAL_UNAVAILABLE',
          message: 'A exclusão definitiva está temporariamente indisponível.',
        });
      try {
        return await purge.execute(request.principal.tenantId, request.principal.userId, params.data.id);
      } catch (error) {
        const code = error instanceof Error ? error.message : 'PURGE_FAILED';
        const known = publicErrors[code];
        if (!known) {
          request.log.error({ code }, 'Falha na exclusão definitiva de conversa');
          return reply.code(503).send({
            error: 'PURGE_UNAVAILABLE',
            message: 'Não foi possível excluir de vez agora. A conversa continua na lixeira.',
          });
        }
        return reply.code(known.status).send({ error: code, message: known.message });
      }
    },
  );
}
