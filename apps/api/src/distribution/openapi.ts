import { EXTERNAL_MCP_TOOL_NAMES, CASE_ANALYSIS_JSON_SCHEMAS } from '@forgelex/mcp-server';
import { getLegalToolContract, getCaseContextToolContract } from '@forgelex/legal-tools';

type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface PublicApiRouteDefinition {
  method: HttpMethod;
  path: string;
  summary: string;
  description: string;
  requiresAuthentication?: boolean;
  scopes?: readonly string[];
  toolName?: string;
  requestBody?: 'object' | 'search-case-law' | 'verify-authority' | 'api-key' | 'account-bootstrap' | 'account-closure' | 'datajud-process';
  requiresIdempotencyKey?: boolean;
  responseSchema?: keyof typeof OPENAPI_SCHEMAS;
  requestSchema?: keyof typeof OPENAPI_SCHEMAS;
}

const draftWriteProperties = {
  title: { type: 'string', minLength: 3 },
  sections: { type: 'array', minItems: 1, maxItems: 100, items: { $ref: '#/components/schemas/DraftSectionRequest' } },
  citations: { type: 'array', maxItems: 500, items: { $ref: '#/components/schemas/DraftCitationRequest' } },
  notes: { type: 'string', maxLength: 2000 },
  baseVersionId: { type: 'string', format: 'uuid' },
  commandId: { type: 'string', format: 'uuid', description: 'Opcional quando saveRecovery é anunciado. Identifica uma intenção de salvamento.' },
};

const OPENAPI_SCHEMAS = {
  SavedResearchRequest: { type: 'object', additionalProperties: false, required: ['operationId'], properties: { operationId: { type: 'string', minLength: 1 } } },
  SavedResearchPermissionRequest: { type: 'object', additionalProperties: false, required: ['clientId', 'grantedAt', 'enabled'], properties: { clientId: { type: 'string', minLength: 1, maxLength: 200 }, grantedAt: { type: 'string', format: 'date-time' }, enabled: { type: 'boolean' } } },
  SavedResearchSummary: { type: 'object', required: ['id', 'operationId', 'criteria', 'resultCount', 'searchedAt', 'savedAt'], properties: { id: { type: 'string', format: 'uuid' }, operationId: { type: 'string' }, criteria: { $ref: '#/components/schemas/SearchCaseLawRequest' }, resultCount: { type: 'integer', minimum: 0 }, searchedAt: { type: 'string', format: 'date-time' }, savedAt: { type: 'string', format: 'date-time' } } },
  SavedResearchList: { type: 'object', required: ['items', 'capacity'], properties: { items: { type: 'array', maxItems: 6, items: { $ref: '#/components/schemas/SavedResearchSummary' } }, capacity: { type: 'integer', const: 6 } } },
  SavedResearchResult: { allOf: [{ $ref: '#/components/schemas/SavedResearchSummary' }, { type: 'object', required: ['results'], properties: { results: { type: 'object', description: 'Resultado original integral da operação concluída, com critérios, decisões e referências às versões conservadas.' } } }] },
  ...CASE_ANALYSIS_JSON_SCHEMAS,
  MatterRename: { type: 'object', additionalProperties: false, required: ['title'], properties: { title: { type: 'string', minLength: 3, maxLength: 200, description: 'Novo nome do caso, depois de aparado.' } } },
  MatterRenameResult: { type: 'object', required: ['id', 'title', 'updatedAt', 'lifecycleRevision'], properties: { id: { type: 'string', format: 'uuid' }, title: { type: 'string' }, updatedAt: { type: 'string', format: 'date-time' }, lifecycleRevision: { type: 'integer', minimum: 0, description: 'Não muda: renomear não é transição de ciclo de vida.' } } },
  LifecycleCommand: { type: 'object', additionalProperties: false, required: ['expectedLifecycleRevision'], properties: { expectedLifecycleRevision: { type: 'integer', minimum: 0 } } },
  PurgeCommand: { type: 'object', additionalProperties: false, required: ['expectedLifecycleRevision', 'confirmation'], properties: { expectedLifecycleRevision: { type: 'integer', minimum: 0 }, confirmation: { type: 'string', minLength: 1, description: 'Nome exato do caso ou ID do documento.' } } },
  LifecycleResult: { type: 'object', required: ['id', 'lifecycleState', 'lifecycleRevision'], properties: { id: { type: 'string', format: 'uuid' }, lifecycleState: { type: 'string', enum: ['ACTIVE', 'ARCHIVED', 'TRASHED', 'PURGED'] }, lifecycleRevision: { type: 'integer', minimum: 0 }, archivedAt: { type: 'string', format: 'date-time' }, trashedAt: { type: 'string', format: 'date-time' }, purgedAt: { type: 'string', format: 'date-time' } } },
  DraftAiAdoptRequest: {type:'object',additionalProperties:false,required:['expectedCurrentVersionId'],properties:{expectedCurrentVersionId:{type:['string','null'],format:'uuid'}}},
  DraftReceivePermission: {oneOf:[{type:'object',additionalProperties:false,required:['enabled'],properties:{enabled:{const:false}}},{type:'object',additionalProperties:false,required:['enabled','destination'],properties:{enabled:{const:true},destination:{oneOf:[{type:'object',additionalProperties:false,required:['mode'],properties:{mode:{const:'NEW'}}},{type:'object',additionalProperties:false,required:['mode','draftId'],properties:{mode:{const:'EXISTING'},draftId:{type:'string',format:'uuid'}}}]}}}]},
  CaseAiSelection: {type:'object',additionalProperties:false,required:['documents','factIds','evidenceIds','thesisIds','authorityIds'],description:'Ao menos um item; até 100 por categoria. Cada documento fixa uma única versão.',properties:{documents:{type:'array',maxItems:100,items:{type:'object',additionalProperties:false,required:['documentId','versionId'],properties:{documentId:{type:'string',format:'uuid'},versionId:{type:'string',format:'uuid'}}}},...Object.fromEntries(['factIds','evidenceIds','thesisIds','authorityIds'].map(k=>[k,{type:'array',maxItems:100,uniqueItems:true,items:{type:'string',format:'uuid'}}]))}},
  CaseAiGrantRequest: {type:'object',additionalProperties:false,required:['oauthClientId','expectedRevision','selection'],properties:{oauthClientId:{type:'string',minLength:1,maxLength:500},expectedRevision:{type:'integer',minimum:0},selection:{$ref:'#/components/schemas/CaseAiSelection'},receivePermission:{$ref:'#/components/schemas/DraftReceivePermission'},analysisPermission:{$ref:'#/components/schemas/AnalysisPermission'}}},
  CaseAiPreviewRequest: {type:'object',additionalProperties:false,required:['selection'],properties:{selection:{$ref:'#/components/schemas/CaseAiSelection'},cursor:{type:'string',maxLength:1024},limit:{type:'integer',minimum:1,maximum:50,default:20}}},
  CaseAiRevokeRequest: {type:'object',additionalProperties:false,required:['expectedRevision'],properties:{expectedRevision:{type:'integer',minimum:1}}},
  CaseAiGrant: {type:'object',additionalProperties:false,required:['id','tenantId','userId','oauthClientId','oauthGrantedAt','matterId','revision','status','selection','createdAt','updatedAt'],properties:{...Object.fromEntries(['id','tenantId','userId','oauthClientId','matterId'].map(k=>[k,{type:'string'}])),...Object.fromEntries(['oauthGrantedAt','createdAt','updatedAt','revokedAt'].map(k=>[k,{type:'string',format:'date-time'}])),revision:{type:'integer',minimum:1},status:{type:'string',enum:['ACTIVE','REVOKED']},selection:{$ref:'#/components/schemas/CaseAiSelection'},receivePermission:{$ref:'#/components/schemas/DraftReceivePermission'},analysisPermission:{$ref:'#/components/schemas/AnalysisPermission'}}},
  CaseAiGrants: {type:'array',items:{$ref:'#/components/schemas/CaseAiGrant'}},
  AuthorizedApplications: {type:'array',items:{type:'object',additionalProperties:false,required:['clientId','displayName','grantedAt'],properties:{clientId:{type:'string'},displayName:{type:'string'},grantedAt:{type:'string',format:'date-time'}}}},
  CaseAiMaterial: {type:'object',additionalProperties:false,required:['kind','id','title'],properties:{kind:{type:'string',enum:['DOCUMENT','FACT','EVIDENCE','THESIS','AUTHORITY']},id:{type:'string',format:'uuid'},title:{type:'string'},versionId:{type:'string',format:'uuid'},versionNumber:{type:'integer',minimum:1},preview:{type:'string'}}},
  CaseAiMaterials: {type:'object',additionalProperties:false,required:['items'],properties:{items:{type:'array',maxItems:50,items:{$ref:'#/components/schemas/CaseAiMaterial'}},nextCursor:{type:'string',maxLength:1024}}},
  CaseAiPreview: {type:'object',additionalProperties:false,required:['matter','counts','items'],properties:{matter:{type:'object',additionalProperties:false,required:['id','title'],properties:{id:{type:'string',format:'uuid'},title:{type:'string'}}},counts:{type:'object',additionalProperties:false,required:['DOCUMENT','FACT','EVIDENCE','THESIS','AUTHORITY'],properties:Object.fromEntries(['DOCUMENT','FACT','EVIDENCE','THESIS','AUTHORITY'].map(k=>[k,{type:'integer',minimum:0,maximum:100}]))},items:{type:'array',maxItems:50,items:{$ref:'#/components/schemas/CaseAiMaterial'}},nextCursor:{type:'string',maxLength:1024}}},
  DataJudProcessRequest: {
    type: 'object', additionalProperties: false, required: ['processNumber'],
    properties: { processNumber: { type: 'string', maxLength: 25, pattern: '^(?:[0-9]{20}|[0-9]{7}-[0-9]{2}\\.[0-9]{4}\\.8\\.02\\.[0-9]{4})$', description: 'Número CNJ do TJAL, com ou sem máscara; valida tribunal 8.02 e dígito verificador.' } },
  },
  DataJudProcessResponse: {
    type: 'object', additionalProperties: false,
    required: ['court', 'processNumber', 'billable', 'consultedAt', 'source', 'notice', 'truncated', 'records'],
    properties: {
      court: { type: 'string', enum: ['TJAL'] }, processNumber: { type: 'string', pattern: '^[0-9]{20}$' },
      billable: { type: 'boolean', enum: [false] }, consultedAt: { type: 'string', format: 'date-time' },
      source: { type: 'object', required: ['name', 'url'], properties: { name: { type: 'string' }, url: { type: 'string', format: 'uri' } } },
      notice: { type: 'string' }, truncated: { type: 'boolean', description: 'Há mais registros na fonte do que o limite de 20 exibidos; não implica ausência de outros graus/classes.' },
      records: { type: 'array', maxItems: 20, items: {
        type: 'object', additionalProperties: false, required: ['id', 'court', 'processNumber', 'subjects', 'movements'],
        properties: {
          id: { type: 'string' }, court: { type: 'string', enum: ['TJAL'] }, processNumber: { type: 'string' }, degree: { type: 'string' },
          filedAt: { type: 'string', description: 'Data original do DataJud, inclusive formato compacto AAAAMMDDhhmmss.' },
          caseClass: { $ref: '#/components/schemas/DataJudNamedCode' }, subjects: { type: 'array', items: { $ref: '#/components/schemas/DataJudNamedCode' } },
          judgingBody: { type: 'object', required: ['codigo', 'nome'], properties: { codigo: { type: 'integer' }, nome: { type: 'string' }, codigoMunicipioIBGE: { type: 'integer' } } },
          sourceUpdatedAt: { type: 'string' }, indexedAt: { type: 'string' },
          movements: { type: 'array', items: {
            type: 'object', additionalProperties: false, required: ['name', 'occurredAt'],
            properties: { code: { type: 'integer' }, name: { type: 'string' }, occurredAt: { type: 'string' },
              complements: { type: 'array', items: { type: 'object', required: ['codigo'], properties: { codigo: { type: 'integer' }, descricao: { type: 'string' }, valor: { type: ['number', 'string'] }, nome: { type: 'string' } } } },
              judgingBody: { type: 'object', required: ['codigoOrgao', 'nomeOrgao'], properties: { codigoOrgao: { type: 'integer' }, nomeOrgao: { type: 'string' } } },
            },
          } },
        },
      } },
    },
  },
  DataJudNamedCode: { type: 'object', additionalProperties: false, required: ['codigo', 'nome'], properties: { codigo: { type: 'integer' }, nome: { type: 'string' } } },
  SearchCaseLawRequest: {
    type: 'object', additionalProperties: false, required: ['query'],
    properties: { query: { type: 'string', minLength: 2, description: 'Sem aspas exige todos os termos relevantes; preposições comuns são ignoradas. Use aspas para frase exata ou OR explícito para alternativas. Informe o ano do julgamento em judgmentYear.' }, court: { type: 'string', enum: ['STJ'] }, judgmentYear: { type: 'integer', minimum: 1989, maximum: new Date().getUTCFullYear(), description: 'Ano da data de julgamento; omitido pesquisa todos os anos.' }, limit: { type: 'integer', minimum: 1, maximum: 20 } },
  },
  AuthorityLookupRequest: {
    type: 'object', additionalProperties: false, required: ['court', 'processNumber'],
    properties: { court: { type: 'string', enum: ['STJ'] }, processNumber: { type: 'string', minLength: 1 }, judgmentDate: { type: 'string', format: 'date' } },
  },
  TribunalCapability: {
    type: 'object', additionalProperties: false, required: ['code', 'searchable', 'verifiable', 'status', 'providerId'],
    properties: { code: { type: 'string' }, searchable: { type: 'boolean' }, verifiable: { type: 'boolean' }, status: { type: 'string', enum: ['ONLINE', 'UNAVAILABLE'] }, providerId: { type: ['string', 'null'] } },
  },
  ErrorResponse: {
    type: 'object', additionalProperties: true, required: ['error', 'message'],
    properties: { error: { type: 'string' }, message: { type: 'string' }, details: { type: 'object' } },
  },
  AccountBootstrapRequest: { type: 'object', additionalProperties: false, required: ['displayName'], properties: { displayName: { type: 'string', minLength: 2, maxLength: 120 } } },
  AccountClosureRequest: {
    type: 'object', additionalProperties: false, required: ['confirmation', 'policyVersion'],
    properties: { confirmation: { type: 'string', enum: ['ENCERRAR MINHA CONTA'] }, policyVersion: { type: 'string', enum: ['2026-09-22.v1'] } },
  },
  AccountClosurePolicyResponse: {
    type: 'object', additionalProperties: false,
    required: ['enabled', 'version', 'confirmation', 'reauthenticationMaxAgeSeconds', 'deadlines', 'consequences', 'retention', 'personalTenantOnly'],
    properties: {
      enabled: { type: 'boolean' }, version: { type: 'string', enum: ['2026-09-22.v1'] }, confirmation: { type: 'string', enum: ['ENCERRAR MINHA CONTA'] },
      reauthenticationMaxAgeSeconds: { type: 'integer' }, deadlines: { type: 'object', required: ['identityHours', 'privateContentDays', 'backupDays'], properties: { identityHours: { type: 'integer' }, privateContentDays: { type: 'integer' }, backupDays: { type: 'integer' } } },
      consequences: { type: 'array', items: { type: 'string' } }, personalTenantOnly: { type: 'boolean', enum: [true] },
      retention: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['category', 'disposition', 'deadline'], properties: { category: { type: 'string' }, disposition: { type: 'string' }, deadline: { type: 'string' } } } },
    },
  },
  AccountClosureAcceptedResponse: {
    type: 'object', additionalProperties: false, required: ['closureId', 'statusToken', 'status', 'requestedAt', 'policyVersion'],
    properties: { closureId: { type: 'string' }, statusToken: { type: 'string' }, status: { type: 'string', enum: ['ACCESS_BLOCKED'] }, requestedAt: { type: 'string', format: 'date-time' }, policyVersion: { type: 'string', enum: ['2026-09-22.v1'] } },
  },
  AccountClosureStatusResponse: {
    type: 'object', additionalProperties: false, required: ['closureId', 'status', 'requestedAt', 'updatedAt'],
    properties: {
      closureId: { type: 'string' }, status: { type: 'string', enum: ['REQUESTED', 'ACCESS_BLOCKED', 'IDENTITY_REMOVED', 'CREDENTIALS_REVOKED', 'CONTENT_PURGING', 'RETAINED_ONLY', 'COMPLETED', 'RECONCILIATION_REQUIRED'] },
      requestedAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' }, accessBlockedAt: { type: 'string', format: 'date-time' }, identityRemovedAt: { type: 'string', format: 'date-time' }, completedAt: { type: 'string', format: 'date-time' }, lastErrorCode: { type: 'string' },
    },
  },
  ApiKeyRequest: { type: 'object', additionalProperties: false, required: ['name'], properties: { name: { type: 'string', minLength: 1 }, scopes: { type: 'array', items: { type: 'string' } } } },
  BillingCheckoutRequest: { type: 'object', additionalProperties: false, properties: { packageId: { type: 'string' }, amountCents: { type: 'integer', minimum: 2500, maximum: 50000 } } },
  PaymentMethodSetupRequest: { type: 'object', additionalProperties: false, properties: { returnUrl: { type: 'string', format: 'uri' } } },
  AutoRechargeRequest: { type: 'object', additionalProperties: false, required: ['enabled'], properties: { enabled: { type: 'boolean' } } },
  RefundRequest: { type: 'object', additionalProperties: false, required: ['purchaseId'], properties: { purchaseId: { type: 'string' }, reason: { type: 'string' } } },
  RefundReviewRequest: { type: 'object', additionalProperties: false, required: ['decision'], properties: { decision: { type: 'string', enum: ['APPROVED', 'REJECTED'] }, reason: { type: 'string' } } },
  WebhookEndpointRequest: { type: 'object', additionalProperties: false, required: ['url', 'eventTypes'], properties: { url: { type: 'string', format: 'uri' }, eventTypes: { type: 'array', minItems: 1, items: { type: 'string' } } } },
  MatterRequest: { type: 'object', additionalProperties: false, required: ['title'], properties: { title: { type: 'string', minLength: 1 }, practiceArea: { type: 'string' }, jurisdiction: { type: 'string' } } },
  MatterDocumentRequest: { type: 'object', additionalProperties: false, required: ['title', 'originalFilename', 'content'], properties: { title: { type: 'string' }, originalFilename: { type: 'string' }, mimeType: { type: 'string' }, content: { type: 'string' } } },
  AuthoritySaveRequest: { type: 'object', additionalProperties: false, required: ['authority'], properties: { authority: { type: 'object' } } },
  FactRequest: { type: 'object', additionalProperties: false, required: ['statement'], properties: { statement: { type: 'string' }, occurredAt: { type: 'string', format: 'date-time' } } },
  EvidenceRequest: { type: 'object', additionalProperties: false, required: ['title'], properties: { title: { type: 'string' }, description: { type: 'string' } } },
  FactSupportRequest: { type: 'object', additionalProperties: false, properties: { evidenceItemId: { type: 'string', format: 'uuid' }, anchorId: { type: 'string', format: 'uuid' }, relation: { type: 'string', enum: ['SUPPORTS', 'CONTRADICTS', 'CONTEXT'] }, note: { type: 'string' } }, anyOf: [{ required: ['evidenceItemId'] }, { required: ['anchorId'] }] },
  TimelineEventRequest: { type: 'object', additionalProperties: false, required: ['title', 'occurredAt'], properties: { title: { type: 'string' }, occurredAt: { type: 'string', format: 'date-time' }, description: { type: 'string' } } },
  LegalIssueRequest: { type: 'object', additionalProperties: false, required: ['statement'], properties: { statement: { type: 'string' }, status: { type: 'string', enum: ['OPEN', 'ADDRESSED', 'DISMISSED'] } } },
  ThesisRequest: { type: 'object', additionalProperties: false, required: ['statement'], properties: { statement: { type: 'string' }, issueId: { type: 'string' } } },
  ResearchMemoRequest: { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, query: { type: 'string' } } },
  ResearchMemoReviewRequest: { type: 'object', additionalProperties: false, required: ['decision'], properties: { decision: { type: 'string', enum: ['APPROVED', 'REJECTED'] }, notes: { type: 'string' } } },
  DraftSectionRequest: { type: 'object', required: ['ordinal', 'title', 'content'], properties: {
    ordinal: { type: 'integer', minimum: 0 }, title: { type: 'string', minLength: 1 }, content: { type: 'string' },
    ...Object.fromEntries(['linkedFactIds','linkedEvidenceIds','linkedAuthorityIds','linkedThesisIds'].map(key => [key, { type: 'array', items: { type: 'string', format: 'uuid' } }])),
  } },
  DraftCitationRequest: { type: 'object', required: ['sectionOrdinal','targetType','targetId','citationText','verified'], properties: {
    sectionOrdinal: { type: 'integer', minimum: 0 }, targetType: { type: 'string', enum: ['AUTHORITY','FACT','EVIDENCE'] },
    targetId: { type: 'string', format: 'uuid' }, citationText: { type: 'string', minLength: 3 }, verified: { type: 'boolean' },
  } },
  DraftRequest: { type: 'object', additionalProperties: false, required: ['title','sections'], properties: draftWriteProperties },
  DraftVersionRequest: { type: 'object', additionalProperties: false, required: ['title','sections'], properties: {
    ...draftWriteProperties, expectedCurrentVersionId: { type: 'string', format: 'uuid', description: 'Obrigatório quando commandId é informado.' },
  } },
  DraftReviewRequest: { type: 'object', additionalProperties: false, properties: { type: { type: 'string', enum: ['all', 'citations', 'fact_support', 'adversarial'] }, versionId: { type: 'string', format: 'uuid' } } },
  DraftReviewCheck: {
    type: 'object', required: ['kind', 'state', 'code', 'message', 'checkedAt'],
    properties: { kind: { type: 'string', enum: ['CITATION', 'FACT_SUPPORT', 'STRUCTURE'] }, state: { type: 'string', enum: ['CONFIRMED', 'ATTENTION', 'UNAVAILABLE', 'NOT_APPLICABLE'] }, code: { type: 'string' }, message: { type: 'string' }, checkedAt: { type: 'string', format: 'date-time' }, sectionId: { type: 'string' }, targetType: { type: 'string', enum: ['AUTHORITY', 'FACT', 'EVIDENCE'] }, targetId: { type: 'string' }, humanConfirmed: { type: 'boolean' }, source: { type: 'object', properties: { method: { type: 'string', enum: ['PERSISTED_CORPUS', 'PROVIDER'] }, providerId: { type: 'string' }, sourceUrl: { type: 'string' }, capturedAt: { type: 'string' }, contentHash: { type: 'string' } } } },
  },
  DraftReviewRun: {
    type: 'object', required: ['id', 'draftVersionId', 'contentHash', 'contextHash', 'mode', 'runNumber', 'state', 'status', 'checks', 'startedAt', 'blockingCount', 'warningCount'],
    properties: { id: { type: 'string' }, tenantId: { type: 'string' }, matterId: { type: 'string' }, draftId: { type: 'string' }, draftVersionId: { type: 'string' }, contentHash: { type: 'string' }, contextHash: { type: 'string' }, mode: { type: 'string', enum: ['ALL', 'CITATION', 'FACT_SUPPORT', 'STRUCTURE'] }, runNumber: { type: 'integer', minimum: 1 }, state: { type: 'string', enum: ['RUNNING', 'COMPLETE', 'INCOMPLETE'] }, status: { type: 'string', enum: ['PASSED', 'WARNINGS', 'BLOCKED', 'INCOMPLETE'] }, startedAt: { type: 'string', format: 'date-time' }, startedBy: { type: 'string' }, completedAt: { type: 'string', format: 'date-time' }, checks: { type: 'array', items: { $ref: '#/components/schemas/DraftReviewCheck' } }, blockingCount: { type: 'integer' }, warningCount: { type: 'integer' } },
  },
  DraftReviewResult: { type: 'object', required: ['draftId', 'draftVersionId', 'run', 'status', 'findings', 'blockingCount', 'warningCount'], properties: { draftId: { type: 'string' }, draftVersionId: { type: 'string' }, run: { $ref: '#/components/schemas/DraftReviewRun' }, status: { type: 'string', enum: ['PASSED', 'WARNINGS', 'BLOCKED', 'INCOMPLETE'] }, findings: { type: 'array', items: { type: 'object' } }, blockingCount: { type: 'integer' }, warningCount: { type: 'integer' } } },
  DraftReviewHistory: { type: 'object', required: ['items'], properties: { items: { type: 'array', items: { $ref: '#/components/schemas/DraftReviewRun' } } } },
  DraftApprovalRequest: { type: 'object', additionalProperties: false, required: ['versionId'], properties: { versionId: { type: 'string' } } },
  DraftApprovalResolutionRequest: { type: 'object', additionalProperties: false, required: ['token', 'decision'], properties: { token: { type: 'string' }, decision: { type: 'string', enum: ['APPROVED', 'REJECTED'] }, reason: { type: 'string' } } },
  ResearchHistoryResponse: {
    type: 'object', additionalProperties: false, required: ['items', 'total'],
    properties: {
      items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'operationId', 'query', 'court', 'resultCount', 'billingMode', 'chargedCents', 'createdAt'], properties: { id: { type: 'string' }, operationId: { type: 'string' }, query: { type: 'string' }, court: { type: 'string' }, judgmentYear: { type: ['integer', 'null'] }, repeatCount: { type: 'integer', minimum: 1 }, resultCount: { type: 'integer' }, billingMode: { type: 'string', enum: ['FREE', 'METERED'] }, chargedCents: { type: 'integer' }, createdAt: { type: 'string', format: 'date-time' } } } },
      total: { type: 'integer', minimum: 0 },
    },
  },
  ReviewQueueResponse: {
    type: 'object', additionalProperties: false, required: ['items', 'total'],
    properties: {
      items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'kind', 'matterId', 'targetId', 'title', 'summary', 'status', 'requestedAt', 'actionUrl'], properties: { id: { type: 'string' }, kind: { type: 'string', enum: ['DRAFT', 'RESEARCH_MEMO'] }, matterId: { type: 'string' }, targetId: { type: 'string' }, title: { type: 'string' }, summary: { type: 'string' }, status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED'] }, requestedAt: { type: 'string', format: 'date-time' }, decidedAt: { type: 'string', format: 'date-time' }, actionUrl: { type: 'string' } } } },
      total: { type: 'integer', minimum: 0 },
    },
  },
  OperationalStatusResponse: {
    type: 'object', additionalProperties: false, required: ['status', 'service', 'checks'],
    properties: { status: { type: 'string', enum: ['ready', 'not_ready'] }, service: { type: 'string' }, checks: { type: 'object', additionalProperties: { type: 'boolean' } } },
  },
  McpConnectionStatusResponse: {
    type: 'object', additionalProperties: false,
    required: ['serviceAvailable', 'mcpUrl', 'authenticatedCredential', 'scopes', 'lastMcpUseAt', 'billableOperationExecuted'],
    properties: {
      serviceAvailable: { type: 'boolean' }, mcpUrl: { type: 'string', format: 'uri' }, authenticatedCredential: { type: 'boolean' },
      scopes: { type: 'array', items: { type: 'string' } }, lastMcpUseAt: { type: ['string', 'null'], format: 'date-time' }, billableOperationExecuted: { type: 'boolean' },
    },
  },
} as const;

const OBJECT_REQUEST_SCHEMA_BY_PATH: Readonly<Record<string, keyof typeof OPENAPI_SCHEMAS>> = {
  '/api/v2/matters/{matterId}': 'MatterRename',
  '/api/v2/matters/{matterId}/analyses/{analysisId}/decisions':'AnalysisDecisions',
  ...Object.fromEntries(['/api/v2/matters/{matterId}', '/api/v2/matters/{matterId}/documents/{documentId}'].flatMap(path => ['archive', 'trash', 'restore', 'purge'].map(action => [`${path}/${action}`, action === 'purge' ? 'PurgeCommand' as const : 'LifecycleCommand' as const]))),
  '/api/v2/matters/{matterId}/drafts/{draftId}/ai-receipts/{receiptId}/adopt':'DraftAiAdoptRequest',
  '/api/v2/matters/{matterId}/ai-access':'CaseAiGrantRequest','/api/v2/matters/{matterId}/ai-access/preview':'CaseAiPreviewRequest','/api/v2/matters/{matterId}/ai-access/{grantId}/revoke':'CaseAiRevokeRequest',
  '/api/v2/billing/checkout': 'BillingCheckoutRequest', '/api/v2/billing/payment-methods/setup': 'PaymentMethodSetupRequest', '/api/v2/billing/auto-recharge': 'AutoRechargeRequest', '/api/v2/billing/refund-requests': 'RefundRequest', '/api/v2/admin/billing/refund-requests/{requestId}/review': 'RefundReviewRequest', '/api/v2/webhooks/endpoints': 'WebhookEndpointRequest', '/api/v2/matters': 'MatterRequest', '/api/v2/matters/{matterId}/documents': 'MatterDocumentRequest', '/api/v2/matters/{matterId}/authorities': 'AuthoritySaveRequest', '/api/v2/matters/{matterId}/facts': 'FactRequest', '/api/v2/matters/{matterId}/evidence': 'EvidenceRequest', '/api/v2/matters/{matterId}/facts/{factId}/support': 'FactSupportRequest', '/api/v2/matters/{matterId}/timeline': 'TimelineEventRequest', '/api/v2/matters/{matterId}/issues': 'LegalIssueRequest', '/api/v2/matters/{matterId}/theses': 'ThesisRequest', '/api/v2/matters/{matterId}/research-memos': 'ResearchMemoRequest', '/api/v2/matters/{matterId}/research-memos/{memoId}/review': 'ResearchMemoReviewRequest', '/api/v2/matters/{matterId}/drafts': 'DraftRequest', '/api/v2/matters/{matterId}/drafts/{draftId}/versions': 'DraftVersionRequest', '/api/v2/matters/{matterId}/drafts/{draftId}/review': 'DraftReviewRequest', '/api/v2/matters/{matterId}/drafts/{draftId}/approval': 'DraftApprovalRequest', '/api/v2/matters/{matterId}/drafts/{draftId}/approval/{requestId}/reissue': 'DraftApprovalRequest', '/api/v2/draft-approvals/resolve': 'DraftApprovalResolutionRequest',
};

export const PUBLIC_API_ROUTES: readonly PublicApiRouteDefinition[] = [
  {method:'get',path:'/api/v2/matters/{matterId}/analyses',summary:'Listar análises dos documentos',description:'Somente sessão web do usuário; resumos das 50 análises mais recentes, sem conteúdo dos documentos.',scopes:['matter:read']},
  {method:'get',path:'/api/v2/matters/{matterId}/analyses/{analysisId}',summary:'Conferir análise recebida',description:'Somente sessão web do usuário; propostas originais com fontes fixadas e decisões registradas.',scopes:['matter:read']},
  {method:'post',path:'/api/v2/matters/{matterId}/analyses/{analysisId}/decisions',summary:'Incorporar ou descartar propostas',description:'Somente sessão web; lote atômico com comparação de revisão, fontes ativas e itens ainda não decididos. Fatos não são confirmados automaticamente.',scopes:['matter:write'],requestBody:'object'},
  ...['/api/v2/matters/{matterId}', '/api/v2/matters/{matterId}/documents/{documentId}'].flatMap(path => ['archive', 'trash', 'restore', 'purge'].map(action => ({ method: 'post' as const, path: `${path}/${action}`, summary: `${action === 'archive' ? 'Arquivar' : action === 'trash' ? 'Mover para a lixeira' : action === 'restore' ? 'Restaurar' : 'Excluir definitivamente'} caso ou documento`, description: 'Somente sessão web do criador ou administrador. Revisão esperada obrigatória; exclusão definitiva somente na lixeira e com journal durável. Conflitos retornam 409; confirmação pendente retorna 503 e operationId.', scopes: ['matter:write'], requestBody: 'object' as const, responseSchema: 'LifecycleResult' as const }))),
  { method: 'get', path: '/api/v2/matter-purge-operations/{operationId}', summary: 'Consultar confirmação de exclusão', description: 'Somente sessão web autorizada. Retorna apenas completed, aborted ou pending; não repete a exclusão.', scopes: ['matter:write'] },
  {method:'get',path:'/api/v2/matters/{matterId}/drafts/{draftId}/ai-receipts',summary:'Listar textos recebidos',description:'Somente sessão web do usuário que autorizou o recebimento; metadados sem conteúdo.',scopes:['matter:read']},
  {method:'get',path:'/api/v2/matters/{matterId}/drafts/{draftId}/ai-receipts/{receiptId}',summary:'Conferir texto recebido',description:'Somente sessão web; versão exata associada ao recibo do usuário.',scopes:['matter:read']},
  {method:'post',path:'/api/v2/matters/{matterId}/drafts/{draftId}/ai-receipts/{receiptId}/adopt',summary:'Usar versão recebida',description:'Somente sessão web; comparação de versão atual e adoção sem aprovação automática.',scopes:['matter:write','draft:write'],requestBody:'object'},
  {method:'get',path:'/api/v2/mcp/authorized-applications',summary:'Listar conexões autorizadas',description:'Somente sessão web. Rótulos do aplicativo não comprovam identidade comercial.',scopes:['matter:read'],responseSchema:'AuthorizedApplications'},
  {method:'get',path:'/api/v2/matters/{matterId}/ai-access',summary:'Consultar permissões da IA',description:'Somente sessão web; permissões do usuário e caso, inclusive revogadas.',scopes:['matter:read'],responseSchema:'CaseAiGrants'},
  {method:'get',path:'/api/v2/matters/{matterId}/ai-access/materials',summary:'Selecionar material do caso',description:'Somente sessão web; catálogo paginado de metadados sem conteúdo documental.',scopes:['matter:read'],responseSchema:'CaseAiMaterials'},
  {method:'post',path:'/api/v2/matters/{matterId}/ai-access/preview',summary:'Ver prévia da seleção',description:'Somente sessão web; somente itens selecionados, versões fixadas e resumo de até 300 caracteres.',scopes:['matter:read'],requestBody:'object',responseSchema:'CaseAiPreview'},
  {method:'put',path:'/api/v2/matters/{matterId}/ai-access',summary:'Permitir acesso da IA',description:'Somente sessão web; concessão OAuth ativa confirmada no servidor. Revisão esperada impede sobrescrever alterações concorrentes.',scopes:['matter:write'],requestBody:'object',responseSchema:'CaseAiGrant'},
  {method:'post',path:'/api/v2/matters/{matterId}/ai-access/{grantId}/revoke',summary:'Revogar acesso da IA',description:'Somente sessão web; bloqueia novas consultas sem recolher conteúdo já enviado.',scopes:['matter:write'],requestBody:'object',responseSchema:'CaseAiGrant'},
  { method: 'post', path: '/api/v2/datajud/tjal/process', summary: 'Consultar processo TJAL no DataJud', description: 'Consulta pública gratuita pelo número CNJ do TJAL. Independe de autenticação, assinatura, saldo e Idempotency-Key; não grava histórico ou operação financeira. Retorna somente metadados e movimentações não sigilosos, com fonte e aviso de possível desatualização. Não integra o catálogo de jurisprudência pago.', requestBody: 'datajud-process', responseSchema: 'DataJudProcessResponse' },
  { method: 'get', path: '/health', summary: 'Healthcheck', description: 'Verifica a disponibilidade do serviço.' },
  { method: 'get', path: '/healthz', summary: 'Liveness', description: 'Verifica se o processo do serviço está ativo.' },
  { method: 'get', path: '/.well-known/oauth-protected-resource', summary: 'Metadados do recurso protegido', description: 'Publica os metadados OAuth do recurso MCP.' },
  { method: 'get', path: '/openapi.json', summary: 'Especificação OpenAPI', description: 'Retorna esta especificação gerada.' },
  { method: 'get', path: '/api/v2/openapi.json', summary: 'Especificação OpenAPI v2', description: 'Retorna esta especificação gerada.' },
  { method: 'get', path: '/api/v2/webhooks/events', summary: 'Eventos de webhook', description: 'Lista os tipos de evento e o contrato de assinatura disponível.' },
  { method: 'post', path: '/api/v2/auth/bootstrap', summary: 'Preparar conta', description: 'Cria de forma idempotente o perfil e o espaço pessoal do usuário autenticado.', requiresAuthentication: true, requestBody: 'account-bootstrap' },
  { method: 'get', path: '/api/v2/auth/me', summary: 'Consultar conta', description: 'Retorna o perfil, o espaço pessoal e o vínculo do usuário autenticado.', requiresAuthentication: true },
  { method: 'get', path: '/api/v2/account/closure-policy', summary: 'Consultar política de encerramento', description: 'Expõe a versão, as consequências e os prazos; não executa encerramento.', requiresAuthentication: true, responseSchema: 'AccountClosurePolicyResponse' },
  { method: 'post', path: '/api/v2/account/closure', summary: 'Solicitar encerramento da conta', description: 'Encerramento irreversível, limitado ao tenant pessoal e desligado por padrão. Exige sessão Supabase com autenticação recente por senha, confirmação exata e Idempotency-Key.', requiresAuthentication: true, requestBody: 'account-closure', requiresIdempotencyKey: true, responseSchema: 'AccountClosureAcceptedResponse' },
  { method: 'get', path: '/api/v2/account/closure/{closureId}', summary: 'Acompanhar encerramento', description: 'Consulta somente o estado e os horários por token opaco, sem sessão ou conteúdo privado.', responseSchema: 'AccountClosureStatusResponse' },
  { method: 'get', path: '/api/v2/billing/account', summary: 'Consultar conta de billing', description: 'Retorna saldo, pacotes, custo das operações ForgeLex e recarga automática.', scopes: ['billing:read'] },
  { method: 'get', path: '/api/v2/billing/transactions', summary: 'Listar extrato', description: 'Lista lançamentos, compras, pagamentos e solicitações de reembolso do tenant.', scopes: ['billing:read'] },
  { method: 'get', path: '/api/v2/billing/invoices', summary: 'Listar faturas', description: 'Lista faturas internas e recibos do provedor de pagamento disponíveis.', scopes: ['billing:read'] },
  { method: 'post', path: '/api/v2/billing/checkout', summary: 'Criar Checkout de créditos', description: 'Cria uma compra avulsa pré-paga em BRL.', scopes: ['billing:write'], requestBody: 'object', requiresIdempotencyKey: true },
  { method: 'get', path: '/api/v2/billing/purchases/{purchaseId}', summary: 'Consultar compra', description: 'Consulta o estado de uma compra do tenant autenticado.', scopes: ['billing:read'] },
  { method: 'get', path: '/api/v2/billing/payment-methods', summary: 'Listar métodos de pagamento', description: 'Lista somente metadados públicos dos cartões salvos.', scopes: ['billing:read'] },
  { method: 'post', path: '/api/v2/billing/payment-methods/setup', summary: 'Preparar método de pagamento', description: 'Prepara um método de pagamento quando o provider ativo oferecer suporte.', scopes: ['billing:write'], requestBody: 'object', requiresIdempotencyKey: true },
  { method: 'put', path: '/api/v2/billing/auto-recharge', summary: 'Configurar recarga automática', description: 'Habilita ou desabilita recarga automática no limite fixo de R$ 5.', scopes: ['billing:write'], requestBody: 'object' },
  { method: 'post', path: '/api/v2/billing/refund-requests', summary: 'Solicitar reembolso', description: 'Registra solicitação manual dentro do prazo de sete dias e limitada ao saldo não consumido.', scopes: ['billing:write'], requestBody: 'object' },
  { method: 'post', path: '/api/v2/webhooks/mercadopago', summary: 'Receber webhook Mercado Pago', description: 'Recebe notificações do Mercado Pago e valida a assinatura HMAC do provedor.' },
  { method: 'get', path: '/api/v2/admin/billing/refund-requests', summary: 'Listar solicitações de reembolso', description: 'Consulta administrativa de solicitações de reembolso.', scopes: ['billing:admin'] },
  { method: 'post', path: '/api/v2/admin/billing/refund-requests/{requestId}/review', summary: 'Revisar solicitação de reembolso', description: 'Aprova ou rejeita manualmente uma solicitação de reembolso.', scopes: ['billing:admin'], requestBody: 'object' },
  { method: 'post', path: '/api/v2/admin/billing/refund-requests/{requestId}/recover', summary: 'Concluir reembolso retido', description: 'Repete, com a mesma chave de idempotência, o estorno aprovado cujo resultado no provedor ficou desconhecido ou cuja liquidação local falhou. Não repete a revisão nem debita a carteira novamente.', scopes: ['billing:admin'] },
  { method: 'get', path: '/readyz', summary: 'Readiness', description: 'Verifica se as dependências locais necessárias estão disponíveis.', responseSchema: 'OperationalStatusResponse' },
  { method: 'get', path: '/api/v2/mcp/connection-status', summary: 'Consultar disponibilidade MCP', description: 'Separa disponibilidade do serviço ForgeLex da validade da credencial MCP, sem executar pesquisa jurídica, criar débito ou expor segredos.', scopes: ['mcp'], responseSchema: 'McpConnectionStatusResponse' },
  { method: 'get', path: '/metrics', summary: 'Métricas internas', description: 'Retorna contadores internos de requisições e latência.', requiresAuthentication: true },
  { method: 'get', path: '/metrics/prometheus', summary: 'Métricas Prometheus', description: 'Expõe as métricas internas em formato compatível com scrape do Prometheus.', requiresAuthentication: true },
  { method: 'get', path: '/api/v2/webhooks/endpoints', summary: 'Listar destinos de webhook', description: 'Lista destinos ativos e revogados do tenant.', scopes: ['webhooks:read'] },
  { method: 'post', path: '/api/v2/webhooks/endpoints', summary: 'Cadastrar destino de webhook', description: 'Cadastra um destino e retorna o segredo uma única vez.', scopes: ['webhooks:write'], requestBody: 'object' },
  { method: 'delete', path: '/api/v2/webhooks/endpoints/{endpointId}', summary: 'Revogar destino de webhook', description: 'Revoga um destino sem apagar seu histórico.', scopes: ['webhooks:write'] },
  { method: 'post', path: '/api/v2/webhooks/endpoints/{endpointId}/test', summary: 'Testar destino de webhook', description: 'Enfileira um evento webhook.test somente para o destino indicado, sem usar um tipo de evento real.', scopes: ['webhooks:write'] },
  { method: 'post', path: '/api/v2/webhooks/endpoints/{endpointId}/reactivate', summary: 'Reativar destino de webhook suspenso', description: 'Confere de novo o endereço do destino e, se for público, o reativa e retoma as entregas retidas. Um destino é suspenso quando seu endereço resolve para uma rede não pública.', scopes: ['webhooks:write'] },
  { method: 'get', path: '/api/v2/webhooks/deliveries', summary: 'Listar entregas de webhook', description: 'Lista entregas e tentativas do tenant.', scopes: ['webhooks:read'] },
  { method: 'post', path: '/api/v2/webhooks/deliveries/{deliveryId}/retry', summary: 'Reprocessar entrega de webhook', description: 'Recoloca uma entrega falha na fila.', scopes: ['webhooks:write'] },
  { method: 'get', path: '/api/v2/tribunals', summary: 'Listar tribunais', description: 'Retorna o catálogo com capabilities derivadas do registro de provedores. Durante a estabilização inicial, somente o STJ é pesquisável; os demais tribunais permanecem visíveis como não habilitados.', scopes: ['research:read'] },
  { method: 'get', path: '/api/v2/research/history', summary: 'Listar histórico de pesquisa', description: 'Lista pesquisas concluídas do usuário autenticado no tenant atual. grouped=true retorna um item por termo, tribunal e ano, com repeatCount e data da última operação. Não contém cópias dos resultados.', scopes: ['research:read'], responseSchema: 'ResearchHistoryResponse' },
  { method: 'get', path: '/api/v2/review-queue', summary: 'Listar fila de revisão', description: 'Lista drafts e memorandos submetidos à revisão humana sem expor tokens ou conteúdo integral.', scopes: ['matter:read'], responseSchema: 'ReviewQueueResponse' },
  { method: 'get', path: '/api/v2/matters', summary: 'Listar casos', description: 'Lista os casos do tenant autenticado.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters', summary: 'Criar caso', description: 'Cria um caso no tenant autenticado.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}', summary: 'Consultar caso', description: 'Retorna um caso e seus documentos.', scopes: ['matter:read'] },
  { method: 'patch', path: '/api/v2/matters/{matterId}', summary: 'Renomear caso', description: 'Somente sessão web do criador ou administrador, e só para caso ativo (em arquivo ou lixeira retorna 409). Não troca a revisão do ciclo de vida. O nome vale de 3 a 200 caracteres depois de aparado.', scopes: ['matter:write'], requestBody: 'object', responseSchema: 'MatterRenameResult' },
  { method: 'post', path: '/api/v2/matters/{matterId}/documents', summary: 'Ingerir documento', description: 'Ingere texto, versão e âncoras de um documento.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/documents/{documentId}', summary: 'Consultar documento', description: 'Retorna o documento e sua versão mais recente.', scopes: ['matter:read'] },
  { method: 'get', path: '/api/v2/matters/{matterId}/authorities', summary: 'Listar authorities salvas', description: 'Lista as autoridades judiciais salvas no caso.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/authorities', summary: 'Salvar authority', description: 'Salva uma autoridade judicial com sua proveniência no caso.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/facts', summary: 'Listar fatos', description: 'Lista fatos e cobertura explícita do caso.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/facts', summary: 'Registrar fato', description: 'Registra um fato candidato no caso.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/evidence', summary: 'Listar provas', description: 'Lista itens de prova do caso.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/evidence', summary: 'Registrar prova', description: 'Registra um item de prova no caso.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'post', path: '/api/v2/matters/{matterId}/facts/{factId}/support', summary: 'Mapear suporte do fato', description: 'Vincula fato a âncora ou prova.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/evidence/coverage', summary: 'Consultar cobertura', description: 'Retorna a cobertura explícita dos fatos.', scopes: ['matter:read'] },
  { method: 'get', path: '/api/v2/matters/{matterId}/timeline', summary: 'Listar linha do tempo', description: 'Lista eventos cronológicos do caso.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/timeline', summary: 'Registrar evento', description: 'Registra evento na linha do tempo.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/issues', summary: 'Listar questões jurídicas', description: 'Lista as questões jurídicas delimitadas para o caso.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/issues', summary: 'Registrar questão jurídica', description: 'Registra uma questão jurídica para orientar a pesquisa do caso.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/theses', summary: 'Listar teses jurídicas', description: 'Lista as teses jurídicas e seus vínculos explícitos no caso.', scopes: ['matter:read'] },
  { method: 'get', path: '/api/v2/matters/{matterId}/thesis-map', summary: 'Montar mapa de teses', description: 'Retorna questões e teses persistidas para orientar a redação do caso.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/theses', summary: 'Registrar tese jurídica', description: 'Registra uma tese com vínculos a questões, fatos, provas e authorities do caso.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/research-memos', summary: 'Listar research memos', description: 'Lista os memorandos de pesquisa do caso e seu estado de revisão humana.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/research-memos', summary: 'Gerar research memo', description: 'Cruza questões e contexto do matter com pesquisa jurisprudencial do ForgeLex. O memo não tem preço próprio nesta fase: a operação é gratuita, embora a chave seja obrigatória para rastreabilidade; a consulta usa somente a infraestrutura STJ habilitada nesta fase.', scopes: ['matter:write', 'research:read'], requestBody: 'object', requiresIdempotencyKey: true },
  { method: 'post', path: '/api/v2/matters/{matterId}/research-memos/{memoId}/review', summary: 'Revisar research memo', description: 'Registra a decisão humana sobre o memorando de pesquisa.', scopes: ['matter:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/drafts', summary: 'Listar rascunhos', description: 'Lista rascunhos do caso. saveRecovery é informado quando a recuperação está habilitada.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/drafts', summary: 'Criar rascunho', description: 'Cria o rascunho e a primeira versão na mesma transação. Quando informado, commandId vincula o resultado ao comando.', scopes: ['draft:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/draft-save-commands/{commandId}', summary: 'Recuperar salvamento', description: 'Quando habilitado, recupera o resultado original do comando para o usuário que o enviou. Retorna 404 se não houver resultado acessível.', scopes: ['draft:write'] },
  { method: 'get', path: '/api/v2/matters/{matterId}/drafts/{draftId}', summary: 'Consultar rascunho', description: 'Retorna o rascunho e sua versão corrente.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/drafts/{draftId}/archive', summary: 'Arquivar rascunho', description: 'Tira o rascunho da lista sem apagar versões, revisões, aprovações nem recibos. Recusa se houver aprovação pendente.', scopes: ['draft:write'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/drafts/{draftId}/restore', summary: 'Restaurar rascunho arquivado', description: 'Devolve o rascunho arquivado à lista, com o status da versão atual.', scopes: ['draft:write'] },
  { method: 'get', path: '/api/v2/matters/{matterId}/drafts/{draftId}/versions/{versionId}', summary: 'Consultar versão do rascunho', description: 'Retorna uma versão imutável com seções e citações. Textos recebidos de IA exigem a sessão web do titular do recibo.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/drafts/{draftId}/versions', summary: 'Criar versão do rascunho', description: 'Cria uma versão imutável do rascunho.', scopes: ['draft:write'], requestBody: 'object' },
  { method: 'post', path: '/api/v2/matters/{matterId}/drafts/{draftId}/review', summary: 'Revisar rascunho', description: 'Confere referências registradas, suporte e estrutura de uma versão; devolve execução persistida e INCOMPLETE quando não concluir.', scopes: ['matter:read', 'draft:write'], requestBody: 'object', responseSchema: 'DraftReviewResult' },
  { method: 'get', path: '/api/v2/matters/{matterId}/drafts/{draftId}/review-runs', summary: 'Consultar conferências da versão', description: 'Histórico em ordem decrescente; versionId opcional seleciona uma versão do caso.', scopes: ['matter:read'], responseSchema: 'DraftReviewHistory' },
  { method: 'get', path: '/api/v2/matters/{matterId}/facts/{factId}/support', summary: 'Consultar fontes vinculadas ao fato', description: 'Retorna o fato, vínculos e cobertura registrada no caso autorizado.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/matters/{matterId}/drafts/{draftId}/approval', summary: 'Solicitar aprovação', description: 'Solicita aprovação humana para uma versão.', scopes: ['draft:write'], requestBody: 'object' },
  { method: 'post', path: '/api/v2/matters/{matterId}/drafts/{draftId}/approval/{requestId}/reissue', summary: 'Recuperar aprovação pendente', description: 'Somente sessão direta do solicitante. Rotaciona o token não utilizado da mesma versão atual e revisada; o token anterior deixa de ser válido.', scopes: ['draft:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/matters/{matterId}/draft-approvals', summary: 'Listar aprovações', description: 'Lista solicitações de aprovação do caso.', scopes: ['matter:read'] },
  { method: 'post', path: '/api/v2/draft-approvals/resolve', summary: 'Resolver aprovação', description: 'Registra decisão humana usando token efêmero.', scopes: ['draft:write'], requestBody: 'object' },
  { method: 'get', path: '/api/v2/jurisprudencias', summary: 'Pesquisar jurisprudência', description: 'Alias compatível da pesquisa faturável na infraestrutura STJ por R$ 0,20 por execução válida. q e Idempotency-Key são obrigatórios; uma consulta sem resultados continua sendo uma operação válida e faturável.', scopes: ['research:read'], toolName: 'research.search_case_law', requiresIdempotencyKey: true },
  { method: 'post', path: '/api/v2/research/search-case-law', summary: 'Pesquisar jurisprudência', description: 'Executa a capability research.search_case_law na infraestrutura STJ com o mesmo serviço usado pelo MCP. A resposta inclui ordering=JUDGMENT_DATE_DESC quando a classificação por relevância excede o prazo e o serviço devolve os julgamentos mais recentes. A operação é faturável por R$ 0,20 por execução válida, inclusive sem resultados. Exige Idempotency-Key e rejeita tribunais não habilitados com 422.', scopes: ['research:read'], toolName: 'research.search_case_law', requestBody: 'search-case-law', requiresIdempotencyKey: true },
  { method: 'post', path: '/api/v2/research/get-authority', summary: 'Obter autoridade', description: 'Obtém uma autoridade STJ identificada e devolve o status de verificação e a proveniência. A operação é gratuita e não gera débito nesta fase; Idempotency-Key é exigida apenas para rastreabilidade.', scopes: ['research:read'], toolName: 'research.get_authority', requestBody: 'verify-authority', requiresIdempotencyKey: true },
  { method: 'post', path: '/api/v2/research/verify-authority', summary: 'Verificar autoridade', description: 'Executa a capability research.verify_authority na infraestrutura STJ com proveniência. A operação é gratuita e não gera débito nesta fase; Idempotency-Key é exigida apenas para rastreabilidade.', scopes: ['research:read'], toolName: 'research.verify_authority', requestBody: 'verify-authority', requiresIdempotencyKey: true },
  { method: 'get', path: '/api/v2/api-keys', summary: 'Listar chaves de API', description: 'Lista somente metadados das chaves do tenant.', scopes: ['credentials:read'] },
  { method: 'post', path: '/api/v2/api-keys', summary: 'Criar chave de API', description: 'Exige sessão de proprietário; cria chave e retorna o segredo uma única vez.', scopes: ['credentials:write'], requestBody: 'api-key' },
  { method: 'delete', path: '/api/v2/api-keys/{keyId}', summary: 'Revogar chave de API', description: 'Exige sessão de proprietário; revoga uma chave do tenant autenticado.', scopes: ['credentials:write'] },
  { method: 'post', path: '/mcp', summary: 'Gateway MCP remoto', description: 'Aceita JSON-RPC 2.0 e expõe somente o pacote MCP externo allowlisted, compartilhando a infraestrutura jurisprudencial da API REST. tools/call exige Idempotency-Key e o MCP não acessa conversas, arquivos ou histórico do host.', scopes: ['mcp'] },
  { method: 'get', path: '/mcp', summary: 'Método MCP não permitido', description: 'Informa que o gateway MCP requer POST.', },
];

function operationId(route: PublicApiRouteDefinition): string {
  return `${route.method}_${route.path.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
}

function pathParameters(path: string): Array<Record<string, unknown>> {
  return [...path.matchAll(/\{([^}]+)\}/g)].map((match) => ({
    name: match[1],
    in: 'path',
    required: true,
    schema: { type: 'string' },
  }));
}

function createOperation(route: PublicApiRouteDefinition): Record<string, unknown> {
  const operation: Record<string, unknown> = {
    operationId: operationId(route),
    summary: route.summary,
    description: route.description,
    responses: {
      '200': { description: 'Operação concluída.' },
      '400': { description: 'Requisição inválida.' },
      '401': { description: 'Credencial ausente ou inválida.' },
      '403': { description: 'Escopo insuficiente.' },
    },
  };
  if (route.responseSchema) {
    const responses = operation.responses as Record<string, Record<string, unknown>>;
    responses['200'] = {
      ...responses['200'],
      content: { 'application/json': { schema: { $ref: `#/components/schemas/${route.responseSchema}` } } },
    };
  }
  if (route.toolName || route.path === '/api/v2/tribunals') {
    (operation.responses as Record<string, unknown>)['422'] = { description: 'Tribunal não habilitado para a capability solicitada.' };
  }
  const parameters = pathParameters(route.path);
  if (parameters.length > 0) operation.parameters = parameters;
  if (route.path === '/api/v2/research/history') {
    operation.parameters = [
      { name: 'grouped', in: 'query', schema: { type: 'boolean', default: false }, description: 'Agrupa termo, tribunal e ano; repeatCount conta todas as operações do grupo.' },
      { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } },
    ];
  }
  if(route.path.endsWith('/ai-access/materials')) operation.parameters=[...parameters,{name:'kind',in:'query',required:true,schema:{type:'string',enum:['DOCUMENT','FACT','EVIDENCE','THESIS','AUTHORITY']}},{name:'cursor',in:'query',schema:{type:'string',maxLength:1024}},{name:'limit',in:'query',schema:{type:'integer',minimum:1,maximum:50,default:20}}];
  if(route.path.includes('/ai-access')||route.path.includes('/ai-receipts')||route.path.includes('/analyses')||route.path==='/api/v2/mcp/authorized-applications') {
    operation['x-forgelex-session-only']=true;
    const responses=operation.responses as Record<string,Record<string,unknown>>;
    responses['200'].headers={'Cache-Control':{schema:{type:'string',enum:['no-store']}}};
  }
  if (route.path === '/api/v2/jurisprudencias') {
    operation.parameters = [
      { name: 'q', in: 'query', required: true, schema: { type: 'string', minLength: 2 } },
      { name: 'court', in: 'query', schema: { type: 'string', enum: ['STJ'] } },
      { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 20, default: 10 } },
      { name: 'judgmentYear', in: 'query', schema: { type: 'integer', minimum: 1989, maximum: new Date().getUTCFullYear() } },
    ];
  }
  if (route.requiresIdempotencyKey) {
    const header = {
      name: 'Idempotency-Key',
      in: 'header',
      required: true,
      description: route.path === '/api/v2/account/closure'
        ? 'Chave opaca para replay idempotente da mesma solicitação irreversível.'
        : 'Chave fornecida pelo cliente para rastreabilidade. Na busca, permite replay financeiro sem novo débito; nas operações gratuitas, não cria replay financeiro.',
      schema: { type: 'string', minLength: 1 },
    };
    operation.parameters = [...(Array.isArray(operation.parameters) ? operation.parameters : []), header];
  }
  if (route.path === '/api/v2/account/closure/{closureId}') {
    operation.parameters = [...(Array.isArray(operation.parameters) ? operation.parameters : []), {
      name: 'X-Closure-Token', in: 'header', required: true,
      description: 'Token opaco entregue somente na aceitação do encerramento.',
      schema: { type: 'string', pattern: '^flx_close_[A-Za-z0-9_-]{43}$' },
    }];
  }
  if (route.requiresAuthentication || (route.scopes && route.scopes.length > 0)) {
    operation.security = [{ BearerAuth: [] }];
    operation['x-forgelex-required-scopes'] = route.scopes;
  }
  if (route.toolName) operation['x-forgelex-tool'] = route.toolName;
  if (route.toolName) {
    const contract = getLegalToolContract(route.toolName)??getCaseContextToolContract(route.toolName);
    if (contract) operation['x-forgelex-tool-contract'] = contract;
  }
  const isBillingRoute = Boolean(route.toolName) || route.path.endsWith('/research-memos');
  if (isBillingRoute) {
    const isMetered = route.toolName === 'research.search_case_law';
    const headers: Record<string, unknown> = {
      'X-ForgeLex-Billing-Mode': {
        description: `Modo de cobrança efetivo: ${isMetered ? 'METERED' : 'FREE'}.`,
        schema: { type: 'string', enum: [isMetered ? 'METERED' : 'FREE'] },
      },
      'X-Credits-Charged': {
        description: isMetered ? 'Créditos debitados pela execução.' : 'Sempre 0 nas operações gratuitas desta fase.',
        schema: { type: 'number', format: 'double' },
      },
      'X-Remaining-Balance': {
        description: 'Saldo de créditos restante após a operação.',
        schema: { type: 'number', format: 'double' },
      },
      'X-Idempotent-Replay': {
        description: isMetered ? 'Indica replay financeiro idempotente.' : 'Sempre false: operações gratuitas não têm replay financeiro.',
        schema: { type: 'string', enum: ['true', 'false'] },
      },
    };
    if (isMetered) {
      headers['X-Billable-Units'] = { description: 'Unidades faturáveis da execução.', schema: { type: 'string' } };
      headers['X-Credit-Cost-Per-Unit'] = { description: 'Custo por unidade em BRL.', schema: { type: 'string', example: '0.20' } };
    }
    (operation.responses as Record<string, unknown>)['200'] = {
      description: 'Operação concluída.',
      headers,
    };
  }
  if (route.requestBody) {
    const schema = route.requestSchema ? { $ref: `#/components/schemas/${route.requestSchema}` } : route.requestBody === 'search-case-law'
      ? { $ref: '#/components/schemas/SearchCaseLawRequest' }
      : route.requestBody === 'verify-authority'
        ? { $ref: '#/components/schemas/AuthorityLookupRequest' }
        : route.requestBody === 'api-key'
          ? { $ref: '#/components/schemas/ApiKeyRequest' }
          : route.requestBody === 'account-bootstrap'
            ? { $ref: '#/components/schemas/AccountBootstrapRequest' }
          : route.requestBody === 'account-closure'
            ? { $ref: '#/components/schemas/AccountClosureRequest' }
          : route.requestBody === 'datajud-process'
            ? { $ref: '#/components/schemas/DataJudProcessRequest' }
          : { $ref: `#/components/schemas/${OBJECT_REQUEST_SCHEMA_BY_PATH[route.path]}` };
    operation.requestBody = { required: true, content: { 'application/json': { schema } } };
  }
  if (route.requiresAuthentication || (route.scopes && route.scopes.length > 0)) {
    Object.assign(operation.responses as Record<string, unknown>, {
      '402': { description: 'Saldo de créditos insuficiente para a operação faturável.' },
      '409': { description: 'Conflito de idempotência ou estado do recurso.' },
      '404': { description: 'Recurso não localizado no tenant autenticado.' },
      '503': { description: 'Infraestrutura jurisprudencial ou provider indisponível.' },
      ...(route.toolName ? { '504': { description: 'Prazo de execução excedido; repetir com a mesma Idempotency-Key.' } } : {}),
    });
  }
  if (route.path === '/api/v2/account/closure') {
    operation['x-forgelex-error-codes'] = [
      'ACCOUNT_CLOSURE_DISABLED', 'ACCOUNT_CLOSURE_REAUTH_REQUIRED', 'ACCOUNT_CLOSURE_CONFIRMATION_INVALID',
      'ACCOUNT_CLOSURE_POLICY_VERSION_MISMATCH', 'ACCOUNT_CLOSURE_REQUIRES_OWNERSHIP_TRANSFER',
      'ACCOUNT_CLOSURE_IDEMPOTENCY_CONFLICT', 'SESSION_REQUIRED',
    ];
    const responses = operation.responses as Record<string, Record<string, unknown>>;
    delete responses['200'];
    responses['202'] = {
      description: 'Conta bloqueada imediatamente; token de acompanhamento entregue.',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/AccountClosureAcceptedResponse' } } },
    };
    responses['400'] = { description: 'Confirmação ou chave de idempotência inválida.' };
    responses['403'] = { description: 'Sessão obrigatória.' };
    responses['404'] = { description: 'Recurso desligado por padrão.' };
    responses['409'] = { description: 'Reautenticação, política, idempotência ou titularidade incompatíveis.' };
  }
  if (route.path === '/api/v2/account/closure/{closureId}') {
    (operation.responses as Record<string, unknown>)['404'] = { description: 'Acompanhamento desabilitado.' };
  }
  if (route.path === '/api/v2/datajud/tjal/process') {
    operation.security = [];
    operation['x-forgelex-billing-mode'] = 'FREE';
    const responses = operation.responses as Record<string, Record<string, unknown>>;
    delete responses['401'];
    delete responses['403'];
    Object.assign(responses, {
      '413': { description: 'Corpo da consulta excede 1 KiB.' },
      '429': { description: 'Limite temporário de requisições por IP/instância ou na fonte.', headers: { 'Retry-After': { schema: { type: 'string' } } } },
      '502': { description: 'Resposta inconsistente, sigilosa ou parcial da fonte; não apresentada como resultado.' },
      '503': { description: 'DataJud indisponível ou chave pública não configurada.' },
      '504': { description: 'DataJud excedeu o prazo de 60 segundos.' },
    });
    responses['200']!.headers = {
      'X-ForgeLex-Billing-Mode': { schema: { type: 'string', enum: ['FREE'] } },
      'X-Credits-Charged': { schema: { type: 'string', enum: ['0'] } },
      'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
    };
  }
  if (route.path.startsWith('/api/v2/research/saved')) {
    operation['x-forgelex-session-only'] = true;
    operation['x-forgelex-billing-mode'] = 'FREE';
    const responses = operation.responses as Record<string, Record<string, unknown>>;
    delete responses['402'];
    responses['200'].headers = {
      'X-ForgeLex-Billing-Mode': { schema: { type: 'string', const: 'FREE' } },
      'X-Credits-Charged': { schema: { type: 'string', const: '0' } },
      'Cache-Control': { schema: { type: 'string', const: 'no-store' } },
    };
    if (route.method === 'delete') { responses['204'] = { description: 'Somente a pesquisa selecionada foi excluída.', headers: responses['200'].headers }; delete responses['200']; }
  }
  if(route.path.includes('/analyses')) {
    const responses=operation.responses as Record<string,unknown>;
    for(const code of ['402','503','504'])delete responses[code];
    responses['500']={description:'Falha interna ao conferir a análise.'};
    operation['x-forgelex-error-codes']=['SESSION_REQUIRED','INVALID_INPUT','ANALYSIS_NOT_FOUND','ANALYSIS_REVIEW_CONFLICT','ANALYSIS_ALREADY_DECIDED','ANALYSIS_SOURCE_UNAVAILABLE','ANALYSIS_FACT_REQUIRED','MATTER_NOT_ACTIVE'];
  }
  if(route.path.includes('/ai-access')||route.path==='/api/v2/mcp/authorized-applications') delete (operation.responses as Record<string,unknown>)['402'];
  for (const status of ['400', '401', '402', '403', '404', '408', '409', '422', '429', '502', '503', '504']) {
    const responses = operation.responses as Record<string, Record<string, unknown>>;
    if (responses[status]) {
      responses[status] = {
        ...responses[status],
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      };
    }
  }
  return operation;
}

const SAVED_RESEARCH_API_ROUTES: readonly PublicApiRouteDefinition[] = [
  { method: 'get', path: '/api/v2/research/saved', summary: 'Listar pesquisas salvas', description: 'Somente sessão web. Gratuito; até seis pesquisas conservadas por usuário.', scopes: ['research:read'], responseSchema: 'SavedResearchList' },
  { method: 'post', path: '/api/v2/research/saved', summary: 'Salvar pesquisa concluída', description: 'Somente sessão web. Gratuito; recupera a operação original do usuário. Sétima vaga retorna 409. Repetição não duplica nem substitui.', scopes: ['research:read'], requestBody: 'object', requestSchema: 'SavedResearchRequest', responseSchema: 'SavedResearchSummary' },
  { method: 'get', path: '/api/v2/research/saved/{id}', summary: 'Abrir pesquisa salva', description: 'Somente sessão web. Gratuito; devolve cópia conservada, sem executar pesquisa ou atualizar as versões.', scopes: ['research:read'], responseSchema: 'SavedResearchResult' },
  { method: 'delete', path: '/api/v2/research/saved/{id}', summary: 'Excluir pesquisa selecionada', description: 'Somente sessão web. Gratuito; não substitui nem exclui outras pesquisas.', scopes: ['research:read'] },
  { method: 'get', path: '/api/v2/research/saved/permissions', summary: 'Consultar permissões dos aplicativos', description: 'Somente sessão web. Gratuito; consulta conexões OAuth atuais e permissão específica de gerenciamento, inicialmente não concedida.', scopes: ['research:read'] },
  { method: 'put', path: '/api/v2/research/saved/permissions', summary: 'Autorizar ou revogar gerenciamento', description: 'Somente sessão web. Gratuito; vincula a permissão ao usuário, aplicativo e concessão OAuth atual. Não amplia acesso a casos.', scopes: ['research:read'], requestBody: 'object', requestSchema: 'SavedResearchPermissionRequest' },
];

export function buildOpenApiDocument(serverUrl = 'http://localhost:3001', options: { savedResearchEnabled?: boolean; decisionUiEnabled?: boolean } = {}): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const route of [...PUBLIC_API_ROUTES, ...(options.savedResearchEnabled ? SAVED_RESEARCH_API_ROUTES : [])]) {
    paths[route.path] ??= {};
    paths[route.path][route.method] = createOperation(route);
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'ForgeLex Public API',
      version: '2.0.0',
      description: 'Contrato gerado a partir das duas superfícies de acesso à mesma infraestrutura jurisprudencial do ForgeLex: API REST para integrações próprias e MCP para ChatGPT ou Claude. Nesta fase, somente research.search_case_law é faturável por R$ 0,20; obtenção, verificação e memo são gratuitos. O ForgeLex não fornece modelo de IA nem cobra tokens; resultados jurídicos preservam a proveniência disponível e nenhuma rota presume efeito externo.',
    },
    servers: [{ url: serverUrl.replace(/\/$/, '') }],
    tags: [{ name: 'Research' }, { name: 'Matters' }, { name: 'Drafts' }, { name: 'Distribution' }, { name: 'MCP' }],
    paths,
    components: {
      schemas: OPENAPI_SCHEMAS,
      securitySchemes: {
        BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'API key or OAuth access token' },
      },
    },
    'x-forgelex-generated-from': 'apps/api/src/distribution/openapi.ts',
    'x-forgelex-external-mcp-tools': [...EXTERNAL_MCP_TOOL_NAMES, ...(options.savedResearchEnabled || options.decisionUiEnabled ? ['research.present_decisions'] : []), ...(options.savedResearchEnabled ? ['research.list_saved_searches', 'research.get_saved_search', 'research.save_search', 'research.delete_saved_search', 'research.allow_saving'] : [])],
    'x-forgelex-case-analysis':{tool:'case.save_analysis',authentication:'OAuth ativo e permissão independente por conexão e caso',inputSchema:{$ref:'#/components/schemas/CaseAnalysisInput'},receiptSchema:{$ref:'#/components/schemas/AnalysisReceipt'},billing:{mode:'FREE',chargedCents:0},maxInputBytes:524288,maxResponseBytes:24576,humanAdoptionRequired:true},
    'x-forgelex-case-context':{authentication:'OAuth ativo + permissão por usuário, aplicativo, concessão e caso',tools:['case.list_shared','case.get_context','case.read_item'],billing:{mode:'FREE',chargedCents:0,isReplay:false},remainingBalanceCents:'ausente nas leituras de contexto',maxResponseBytes:24576,writeAccess:false},
  };
}
