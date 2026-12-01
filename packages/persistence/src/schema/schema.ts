import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const agenticTenantGuards = sqliteTable('agentic_tenant_guards', {
  tenantKey: text('tenant_key').primaryKey(), closed: integer('closed').notNull().default(0),
});

export const agenticCommandOwners = sqliteTable('agentic_command_owners', {
  id: text('id').primaryKey(), tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(), version: integer('version').notNull().default(0),
});
export const agenticCommands = sqliteTable('agentic_commands', {
  id: text('id').primaryKey(), tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(),
  idempotencyKey: text('idempotency_key').notNull(), inputHash: text('input_hash').notNull(), executionId: text('execution_id').notNull(), createdAt: text('created_at').notNull(),
}, t => [uniqueIndex('agentic_commands_owner_key_idx').on(t.tenantId,t.userId,t.idempotencyKey)]);
export const agenticExecutionJobs = sqliteTable('agentic_execution_jobs', {
  executionId: text('execution_id').primaryKey().references(() => agenticExecutions.id), tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(),
  state: text('state').notNull(), leaseExpiresAt: text('lease_expires_at'), budgetReleasePending: integer('budget_release_pending').notNull().default(0), budgetReleaseNextAt: text('budget_release_next_at'), payloadJson: text('payload_json').notNull(), createdAt: text('created_at').notNull(),
  /** Mirror of the persisted admission deadline; null once admitted or when the job waits for the user. */
  admissionExpiresAt: text('admission_expires_at'),
}, t => [index('agentic_execution_jobs_ready_idx').on(t.state,t.leaseExpiresAt), index('agentic_execution_jobs_admission_idx').on(t.admissionExpiresAt)]);
export const agenticExecutionCalls = sqliteTable('agentic_execution_calls', {
  id: text('id').primaryKey(), executionId: text('execution_id').notNull().references(() => agenticExecutions.id), callId: text('call_id').notNull(),
  state: text('state').notNull(), payloadJson: text('payload_json').notNull(),
}, t => [uniqueIndex('agentic_execution_calls_key_idx').on(t.executionId,t.callId)]);

export const agenticConversations = sqliteTable('agentic_conversations', {
  id: text('id').primaryKey(), tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(),
  objective: text('objective').notNull(), matterId: text('matter_id').references(() => matters.id),
  contextRevision: integer('context_revision').notNull(), createdAt: text('created_at').notNull(),
  historyHiddenAt: text('history_hidden_at'),
}, t => [index('agentic_conversations_owner_idx').on(t.tenantId, t.userId)]);
export const agenticContexts = sqliteTable('agentic_contexts', {
  id: text('id').primaryKey(), conversationId: text('conversation_id').notNull().references(() => agenticConversations.id),
  revision: integer('revision').notNull(), payloadJson: text('payload_json').notNull(), createdAt: text('created_at').notNull(),
}, t => [uniqueIndex('agentic_contexts_revision_idx').on(t.conversationId, t.revision)]);
export const agenticExecutions = sqliteTable('agentic_executions', {
  id: text('id').primaryKey(), tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(),
  conversationId: text('conversation_id').notNull().references(() => agenticConversations.id),
  idempotencyKey: text('idempotency_key').notNull(), inputHash: text('input_hash').notNull(),
  payloadJson: text('payload_json').notNull(), eventSequence: integer('event_sequence').notNull().default(0),
}, t => [uniqueIndex('agentic_executions_key_idx').on(t.tenantId, t.userId, t.idempotencyKey), index('agentic_executions_conversation_idx').on(t.conversationId)]);
export const agenticMessages = sqliteTable('agentic_messages', {
  id: text('id').primaryKey(), conversationId: text('conversation_id').notNull().references(() => agenticConversations.id),
  executionId: text('execution_id').references(() => agenticExecutions.id), sequence: integer('sequence').notNull(),
  payloadJson: text('payload_json').notNull(), createdAt: text('created_at').notNull(),
}, t => [uniqueIndex('agentic_messages_sequence_idx').on(t.conversationId, t.sequence)]);
export const agenticEvents = sqliteTable('agentic_events', {
  id: text('id').primaryKey(), executionId: text('execution_id').notNull().references(() => agenticExecutions.id),
  sequence: integer('sequence').notNull(), type: text('type').notNull(), payloadJson: text('payload_json').notNull(), createdAt: text('created_at').notNull(),
}, t => [uniqueIndex('agentic_events_sequence_idx').on(t.executionId, t.sequence)]);

export const caseAiAccessGrants = sqliteTable('case_ai_access_grants', {
 analysisPermissionJson: text('analysis_permission_json').notNull().default('{"enabled":false}'),
 receivePermissionJson: text('receive_permission_json').notNull().default('{"enabled":false}'),
 id:text('id').primaryKey(),tenantId:text('tenant_id').notNull(),userId:text('user_id').notNull(),
 oauthClientId:text('oauth_client_id').notNull(),oauthGrantedAt:text('oauth_granted_at').notNull(),
 matterId:text('matter_id').notNull().references(()=>matters.id),revision:integer('revision').notNull(),
 status:text('status').notNull(),selectionJson:text('selection_json').notNull(),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull(),revokedAt:text('revoked_at'),
},t=>[uniqueIndex('case_ai_access_owner_client_matter_idx').on(t.tenantId,t.userId,t.oauthClientId,t.matterId)]);

export const caseAnalysisReceipts = sqliteTable('case_analysis_receipts', {
  id: text('id').primaryKey(), tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(),
  matterId: text('matter_id').notNull().references(() => matters.id),
  oauthClientId: text('oauth_client_id').notNull(), oauthGrantedAt: text('oauth_granted_at').notNull(),
  grantRevision: integer('grant_revision').notNull(), keyHash: text('key_hash').notNull(), payloadHash: text('payload_hash').notNull(),
  objective: text('objective').notNull(), itemsJson: text('items_json').notNull(), decisionsJson: text('decisions_json').notNull().default('{}'),
  revision: integer('revision').notNull().default(1), receivedAt: text('received_at').notNull(),
}, t => [uniqueIndex('case_analysis_scope_key_idx').on(t.tenantId,t.userId,t.oauthClientId,t.oauthGrantedAt,t.matterId,t.keyHash), index('case_analysis_matter_idx').on(t.tenantId,t.matterId)]);

export const forgelexUserProfiles = sqliteTable(
  'forgelex_user_profiles',
  {
    id: text('id').primaryKey(),
    supabaseUserId: text('supabase_user_id').notNull(),
    email: text('email').notNull(),
    displayName: text('display_name').notNull(),
    status: text('status').notNull().default('ACTIVE'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deactivatedAt: text('deactivated_at'),
  },
  (table) => [uniqueIndex('forgelex_user_profiles_supabase_id_idx').on(table.supabaseUserId)],
);

export const forgelexTenants = sqliteTable(
  'forgelex_tenants',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    status: text('status').notNull().default('ACTIVE'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deactivatedAt: text('deactivated_at'),
  },
  (table) => [index('forgelex_tenants_status_idx').on(table.status)],
);

export const forgelexTenantMemberships = sqliteTable(
  'forgelex_tenant_memberships',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id')
      .notNull()
      .references(() => forgelexTenants.id),
    userId: text('user_id')
      .notNull()
      .references(() => forgelexUserProfiles.id),
    role: text('role').notNull().default('OWNER'),
    status: text('status').notNull().default('ACTIVE'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    revokedAt: text('revoked_at'),
  },
  (table) => [
    uniqueIndex('forgelex_tenant_memberships_tenant_user_idx').on(table.tenantId, table.userId),
    index('forgelex_tenant_memberships_user_status_idx').on(table.userId, table.status),
  ],
);

export const accountClosures = sqliteTable(
  'account_closures',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id'),
    userId: text('user_id'),
    tenantId: text('tenant_id'),
    subjectHash: text('subject_hash').notNull().unique(),
    userHash: text('user_hash').notNull(),
    tenantHash: text('tenant_hash').notNull(),
    statusTokenHash: text('status_token_hash').notNull().unique(),
    idempotencyKeyHash: text('idempotency_key_hash').notNull(),
    requestFingerprint: text('request_fingerprint').notNull(),
    policyVersion: text('policy_version').notNull(),
    status: text('status').notNull(),
    requestedAt: text('requested_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    accessBlockedAt: text('access_blocked_at'),
    identityRemovedAt: text('identity_removed_at'),
    completedAt: text('completed_at'),
    nextAttemptAt: text('next_attempt_at'),
    attemptCount: integer('attempt_count').notNull().default(0),
    lastErrorCode: text('last_error_code'),
  },
  (table) => [
    uniqueIndex('account_closures_subject_idempotency_idx').on(table.subjectHash, table.idempotencyKeyHash),
    index('account_closures_status_due_idx').on(table.status, table.nextAttemptAt),
  ],
);

export const accountClosureSteps = sqliteTable(
  'account_closure_steps',
  {
    id: text('id').primaryKey(),
    closureId: text('closure_id').notNull().references(() => accountClosures.id),
    stepType: text('step_type').notNull(),
    status: text('status').notNull(),
    attemptCount: integer('attempt_count').notNull().default(0),
    leaseOwner: text('lease_owner'),
    leaseExpiresAt: text('lease_expires_at'),
    nextAttemptAt: text('next_attempt_at'),
    lastErrorCode: text('last_error_code'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    completedAt: text('completed_at'),
  },
  (table) => [
    uniqueIndex('account_closure_steps_closure_type_idx').on(table.closureId, table.stepType),
    index('account_closure_steps_due_idx').on(table.status, table.nextAttemptAt),
  ],
);

export const retentionExceptions = sqliteTable(
  'retention_exceptions',
  {
    id: text('id').primaryKey(),
    closureId: text('closure_id').notNull().references(() => accountClosures.id),
    category: text('category').notNull(),
    legalBasisReference: text('legal_basis_reference').notNull(),
    authorityReference: text('authority_reference').notNull(),
    responsible: text('responsible').notNull(),
    startsAt: text('starts_at').notNull(),
    reviewAt: text('review_at').notNull(),
    endsAt: text('ends_at'),
    status: text('status').notNull(),
  },
  (table) => [index('retention_exceptions_closure_status_idx').on(table.closureId, table.status, table.reviewAt)],
);

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  matterId: text('matter_id'),
  status: text('status').notNull(),
  model: text('model').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  completedAt: text('completed_at'),
});

export const sessionMessages = sqliteTable('session_messages', {
  id: text('id').primaryKey(),
  sessionId: text('session_id')
    .notNull()
    .references(() => sessions.id),
  role: text('role').notNull(),
  content: text('content').notNull(),
  metadata: text('metadata'),
  createdAt: text('created_at').notNull(),
});

export const approvals = sqliteTable('approvals', {
  id: text('id').primaryKey(),
  sessionId: text('session_id')
    .notNull()
    .references(() => sessions.id),
  toolName: text('tool_name').notNull(),
  callId: text('call_id').notNull(),
  approvalToken: text('approval_token').notNull().unique(),
  proposedAction: text('proposed_action').notNull(),
  parametersSummary: text('parameters_summary').notNull(),
  status: text('status').notNull().default('PENDING'),
  requestedAt: text('requested_at').notNull(),
  decidedAt: text('decided_at'),
  decidedBy: text('decided_by'),
});

export const checkpoints = sqliteTable('checkpoints', {
  id: text('id').primaryKey(),
  sessionId: text('session_id')
    .notNull()
    .references(() => sessions.id),
  turnNumber: integer('turn_number').notNull(),
  stateSnapshot: text('state_snapshot').notNull(),
  createdAt: text('created_at').notNull(),
});

export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  toolName: text('tool_name'),
  durationMs: integer('duration_ms').notNull(),
  status: text('status').notNull(),
  payloadHash: text('payload_hash').notNull(),
  costMetadata: text('cost_metadata'),
  createdAt: text('created_at').notNull(),
});

const lifecycleColumns = () => ({
  lifecycleState: text('lifecycle_state').notNull().default('ACTIVE'),
  lifecycleRevision: integer('lifecycle_revision').notNull().default(0),
  previousLifecycleState: text('previous_lifecycle_state'),
  archivedAt: text('archived_at'), archivedBy: text('archived_by'),
  trashedAt: text('trashed_at'), trashedBy: text('trashed_by'),
  restoredAt: text('restored_at'), restoredBy: text('restored_by'),
  purgedAt: text('purged_at'), purgedBy: text('purged_by'),
});

export const agenticConversationPurgeOperations = sqliteTable('agentic_conversation_purge_operations', {
  operationId: text('operation_id').primaryKey(), tenantId: text('tenant_id').notNull(),
  conversationId: text('conversation_id').notNull(), fingerprint: text('fingerprint').notNull(),
  localState: text('local_state').notNull(), preparedAt: text('prepared_at').notNull(),
  completedAt: text('completed_at'), countsJson: text('counts_json').notNull().default('{}'),
}, t => [index('agentic_conversation_purge_target_idx').on(t.tenantId, t.conversationId)]);

export const matterLifecyclePurgeOperations = sqliteTable('matter_lifecycle_purge_operations', {
  operationId: text('operation_id').primaryKey(), tenantId: text('tenant_id').notNull(),
  matterId: text('matter_id').notNull(), documentId: text('document_id'),
  expectedLifecycleRevision: integer('expected_lifecycle_revision').notNull(),
  fingerprint: text('fingerprint').notNull(), localState: text('local_state').notNull(),
  preparedAt: text('prepared_at').notNull(), completedAt: text('completed_at'),
  countsJson: text('counts_json').notNull().default('{}'),
});

export const matters = sqliteTable('matters', {
  ...lifecycleColumns(),
  previousBusinessStatus: text('previous_business_status'),
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  clientId: text('client_id'),
  title: text('title').notNull(),
  description: text('description'),
  practiceArea: text('practice_area'),
  jurisdiction: text('jurisdiction'),
  status: text('status').notNull(),
  createdBy: text('created_by').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const legalDocuments = sqliteTable('legal_documents', {
  ...lifecycleColumns(),
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  matterId: text('matter_id')
    .notNull()
    .references(() => matters.id),
  title: text('title').notNull(),
  originalFilename: text('original_filename').notNull(),
  mimeType: text('mime_type').notNull(),
  byteSize: integer('byte_size').notNull(),
  contentHash: text('content_hash').notNull(),
  status: text('status').notNull(),
  createdBy: text('created_by').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const documentVersions = sqliteTable('document_versions', {
  id: text('id').primaryKey(),
  documentId: text('document_id')
    .notNull()
    .references(() => legalDocuments.id),
  versionNumber: integer('version_number').notNull(),
  contentHash: text('content_hash').notNull(),
  content: text('content').notNull(),
  createdAt: text('created_at').notNull(),
});

export const documentAnchors = sqliteTable('document_anchors', {
  id: text('id').primaryKey(),
  documentVersionId: text('document_version_id')
    .notNull()
    .references(() => documentVersions.id),
  anchorKey: text('anchor_key').notNull(),
  anchorType: text('anchor_type').notNull(),
  ordinal: integer('ordinal').notNull(),
  startOffset: integer('start_offset').notNull(),
  endOffset: integer('end_offset').notNull(),
  text: text('text').notNull(),
  contentHash: text('content_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

export const facts = sqliteTable(
  'facts',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id')
      .notNull()
      .references(() => matters.id),
    statement: text('statement').notNull(),
    category: text('category').notNull(),
    status: text('status').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('facts_tenant_matter_idx').on(table.tenantId, table.matterId, table.createdAt)],
);

export const factSourceLinks = sqliteTable(
  'fact_source_links',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id')
      .notNull()
      .references(() => matters.id),
    factId: text('fact_id')
      .notNull()
      .references(() => facts.id),
    documentAnchorId: text('document_anchor_id')
      .notNull()
      .references(() => documentAnchors.id),
    relation: text('relation').notNull(),
    note: text('note'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('fact_source_links_unique_idx').on(table.factId, table.documentAnchorId, table.relation),
    index('fact_source_links_tenant_matter_idx').on(table.tenantId, table.matterId),
  ],
);

export const evidenceItems = sqliteTable(
  'evidence_items',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id')
      .notNull()
      .references(() => matters.id),
    title: text('title').notNull(),
    description: text('description'),
    evidenceType: text('evidence_type').notNull(),
    status: text('status').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('evidence_items_tenant_matter_idx').on(table.tenantId, table.matterId, table.createdAt)],
);

export const evidenceSourceLinks = sqliteTable(
  'evidence_source_links',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id')
      .notNull()
      .references(() => matters.id),
    evidenceItemId: text('evidence_item_id')
      .notNull()
      .references(() => evidenceItems.id),
    documentAnchorId: text('document_anchor_id')
      .notNull()
      .references(() => documentAnchors.id),
    relation: text('relation').notNull(),
    note: text('note'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('evidence_source_links_unique_idx').on(table.evidenceItemId, table.documentAnchorId, table.relation),
    index('evidence_source_links_tenant_matter_idx').on(table.tenantId, table.matterId),
  ],
);

export const evidenceLinks = sqliteTable(
  'evidence_links',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id')
      .notNull()
      .references(() => matters.id),
    factId: text('fact_id')
      .notNull()
      .references(() => facts.id),
    evidenceItemId: text('evidence_item_id')
      .notNull()
      .references(() => evidenceItems.id),
    relation: text('relation').notNull(),
    note: text('note'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('evidence_links_unique_idx').on(table.factId, table.evidenceItemId, table.relation),
    index('evidence_links_tenant_matter_idx').on(table.tenantId, table.matterId),
  ],
);

export const timelineEvents = sqliteTable(
  'timeline_events',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id')
      .notNull()
      .references(() => matters.id),
    title: text('title').notNull(),
    eventDate: text('event_date').notNull(),
    description: text('description'),
    sourceAnchorId: text('source_anchor_id').references(() => documentAnchors.id),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('timeline_events_tenant_matter_date_idx').on(table.tenantId, table.matterId, table.eventDate)],
);

export const drafts = sqliteTable(
  'drafts',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    title: text('title').notNull(),
    status: text('status').notNull(),
    currentVersionId: text('current_version_id'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('drafts_tenant_matter_updated_idx').on(table.tenantId, table.matterId, table.updatedAt)],
);

export const draftVersions = sqliteTable(
  'draft_versions',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    draftId: text('draft_id').notNull().references(() => drafts.id),
    versionNumber: integer('version_number').notNull(),
    source: text('source').notNull(),
    contentHash: text('content_hash').notNull(),
    status: text('status').notNull(),
    createdBy: text('created_by').notNull(),
    notes: text('notes'),
    derivedFromVersionId: text('derived_from_version_id'),
    editorialReviewsJson: text('editorial_reviews_json'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('draft_versions_draft_number_idx').on(table.draftId, table.versionNumber),
    index('draft_versions_tenant_matter_idx').on(table.tenantId, table.matterId, table.createdAt),
  ],
);

export const draftSaveCommands = sqliteTable('draft_save_commands', {
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  commandId: text('command_id').notNull(),
  matterId: text('matter_id').notNull().references(() => matters.id),
  inputHash: text('input_hash').notNull(),
  versionId: text('version_id').references(() => draftVersions.id, { onDelete: 'cascade' }),
  receiptJson: text('receipt_json'),
  createdAt: text('created_at').notNull(),
}, (table) => [
  primaryKey({ columns: [table.tenantId, table.userId, table.commandId] }),
  index('draft_save_commands_matter_idx').on(table.tenantId, table.matterId),
  index('draft_save_commands_version_idx').on(table.versionId),
]);

export const draftAiReceipts = sqliteTable('draft_ai_receipts', {
  id: text('id').primaryKey(), tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(),
  oauthClientId: text('oauth_client_id').notNull(), oauthGrantedAt: text('oauth_granted_at').notNull(),
  matterId: text('matter_id').notNull().references(() => matters.id),
  grantId: text('grant_id').notNull().references(() => caseAiAccessGrants.id), grantRevision: integer('grant_revision').notNull(),
  draftId: text('draft_id').notNull().references(() => drafts.id), versionId: text('version_id').notNull().references(() => draftVersions.id),
  versionNumber: integer('version_number').notNull(), destinationJson: text('destination_json').notNull(),
  keyHash: text('key_hash').notNull(), payloadHash: text('payload_hash').notNull(), referencesJson: text('references_json').notNull(),
  receivedAt: text('received_at').notNull(),
}, (t) => [
  uniqueIndex('draft_ai_receipts_scope_key_idx').on(t.tenantId, t.userId, t.oauthClientId, t.oauthGrantedAt, t.matterId, t.keyHash),
  uniqueIndex('draft_ai_receipts_version_idx').on(t.versionId),
]);

export const draftSections = sqliteTable(
  'draft_sections',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    draftId: text('draft_id').notNull().references(() => drafts.id),
    draftVersionId: text('draft_version_id').notNull().references(() => draftVersions.id),
    ordinal: integer('ordinal').notNull(),
    title: text('title').notNull(),
    content: text('content').notNull(),
    linkedFactIds: text('linked_fact_ids').notNull(),
    linkedEvidenceIds: text('linked_evidence_ids').notNull(),
    linkedAuthorityIds: text('linked_authority_ids').notNull(),
    linkedThesisIds: text('linked_thesis_ids').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('draft_sections_version_ordinal_idx').on(table.draftVersionId, table.ordinal)],
);

export const citationAnchors = sqliteTable(
  'citation_anchors',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    draftId: text('draft_id').notNull().references(() => drafts.id),
    draftVersionId: text('draft_version_id').notNull().references(() => draftVersions.id),
    sectionId: text('section_id').notNull().references(() => draftSections.id),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    citationText: text('citation_text').notNull(),
    verified: integer('verified', { mode: 'boolean' }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('citation_anchors_version_idx').on(table.draftVersionId, table.sectionId)],
);

export const draftReviewRuns = sqliteTable('draft_review_runs', {
  id: text('id').primaryKey(), tenantId: text('tenant_id').notNull(),
  matterId: text('matter_id').notNull().references(() => matters.id),
  draftId: text('draft_id').notNull().references(() => drafts.id),
  draftVersionId: text('draft_version_id').notNull().references(() => draftVersions.id),
  contentHash: text('content_hash').notNull(), contextHash: text('context_hash').notNull(),
  runNumber: integer('run_number').notNull(), mode: text('mode').notNull(),
  state: text('state').notNull(), status: text('status').notNull(),
  startedBy: text('started_by').notNull(), startedAt: text('started_at').notNull(),
  completedAt: text('completed_at'), checksJson: text('checks_json').notNull(),
  blockingCount: integer('blocking_count').notNull(), warningCount: integer('warning_count').notNull(),
}, (t) => [uniqueIndex('draft_review_runs_version_number_idx').on(t.draftVersionId, t.runNumber), index('draft_review_runs_context_idx').on(t.tenantId, t.matterId, t.draftId)]);

export const draftReviewFindings = sqliteTable(
  'draft_review_findings',
  {
    id: text('id').primaryKey(),
    reviewRunId: text('review_run_id').references(() => draftReviewRuns.id),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    draftId: text('draft_id').notNull().references(() => drafts.id),
    draftVersionId: text('draft_version_id').notNull().references(() => draftVersions.id),
    reviewType: text('review_type').notNull(),
    severity: text('severity').notNull(),
    code: text('code').notNull(),
    message: text('message').notNull(),
    sectionId: text('section_id'),
    targetId: text('target_id'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('draft_review_findings_version_idx').on(table.tenantId, table.draftVersionId, table.severity)],
);

export const draftApprovalRequests = sqliteTable(
  'draft_approval_requests',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    draftId: text('draft_id').notNull().references(() => drafts.id),
    draftVersionId: text('draft_version_id').notNull().references(() => draftVersions.id),
    requestedBy: text('requested_by').notNull(),
    proposedAction: text('proposed_action').notNull(),
    status: text('status').notNull(),
    requestedAt: text('requested_at').notNull(),
    decidedAt: text('decided_at'),
    decidedBy: text('decided_by'),
    decisionReason: text('decision_reason'),
  },
  (table) => [index('draft_approval_requests_tenant_status_idx').on(table.tenantId, table.status, table.requestedAt)],
);

export const draftApprovalDecisions = sqliteTable(
  'draft_approval_decisions',
  {
    id: text('id').primaryKey(),
    requestId: text('request_id').notNull().references(() => draftApprovalRequests.id),
    tenantId: text('tenant_id').notNull(),
    decision: text('decision').notNull(),
    decidedBy: text('decided_by').notNull(),
    reason: text('reason'),
    decidedAt: text('decided_at').notNull(),
  },
  (table) => [index('draft_approval_decisions_request_idx').on(table.tenantId, table.requestId, table.decidedAt)],
);

export const draftApprovalTokens = sqliteTable(
  'draft_approval_tokens',
  {
    id: text('id').primaryKey(),
    requestId: text('request_id').notNull().references(() => draftApprovalRequests.id),
    tenantId: text('tenant_id').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    issuedAt: text('issued_at').notNull(),
    expiresAt: text('expires_at'),
    usedAt: text('used_at'),
  },
  (table) => [index('draft_approval_tokens_request_idx').on(table.tenantId, table.requestId)],
);

export const apiKeys = sqliteTable(
  'api_keys',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    subjectId: text('subject_id').notNull(),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    keyPrefix: text('key_prefix').notNull(),
    tokenHash: text('token_hash').notNull(),
    roles: text('roles').notNull(),
    scopes: text('scopes').notNull(),
    createdAt: text('created_at').notNull(),
    revokedAt: text('revoked_at'),
  },
  (table) => [
    uniqueIndex('api_keys_token_hash_idx').on(table.tokenHash),
    index('api_keys_tenant_created_idx').on(table.tenantId, table.createdAt),
  ],
);

export const matterAuthorities = sqliteTable(
  'matter_authorities',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    authorityId: text('authority_id').notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    authorityJson: text('authority_json').notNull(),
    savedBy: text('saved_by').notNull(),
    savedAt: text('saved_at').notNull(),
  },
  (table) => [
    uniqueIndex('matter_authorities_matter_dedupe_idx').on(table.matterId, table.dedupeKey),
    index('matter_authorities_tenant_matter_saved_idx').on(table.tenantId, table.matterId, table.savedAt),
  ],
);

export const legalIssues = sqliteTable(
  'legal_issues',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    statement: text('statement').notNull(),
    status: text('status').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('legal_issues_tenant_matter_updated_idx').on(table.tenantId, table.matterId, table.updatedAt)],
);

export const researchMemos = sqliteTable(
  'research_memos',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    query: text('query').notNull(),
    issueIds: text('issue_ids').notNull(),
    workflowId: text('workflow_id').notNull(),
    workflowVersion: text('workflow_version').notNull(),
    memoJson: text('memo_json').notNull(),
    status: text('status').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    reviewedBy: text('reviewed_by'),
    reviewedAt: text('reviewed_at'),
    reviewReason: text('review_reason'),
  },
  (table) => [
    uniqueIndex('research_memos_tenant_matter_idempotency_idx').on(table.tenantId, table.matterId, table.idempotencyKey),
    index('research_memos_tenant_matter_updated_idx').on(table.tenantId, table.matterId, table.updatedAt),
  ],
);

export const researchSearchHistory = sqliteTable(
  'research_search_history',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    userId: text('user_id').notNull(),
    operationId: text('operation_id').notNull(),
    matterId: text('matter_id').references(() => matters.id),
    query: text('query').notNull(),
    court: text('court').notNull(),
    judgmentYear: integer('judgment_year'),
    resultCount: integer('result_count').notNull(),
    billingMode: text('billing_mode').notNull(),
    chargedCents: integer('charged_cents').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('research_history_tenant_operation_unique').on(table.tenantId, table.operationId),
    index('research_history_tenant_user_created_idx').on(table.tenantId, table.userId, table.createdAt),
  ],
);

export const matterAuthorityVerifications = sqliteTable(
  'matter_authority_verifications',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    savedAuthorityId: text('saved_authority_id').notNull().references(() => matterAuthorities.id),
    status: text('status').notNull(),
    checkedAt: text('checked_at').notNull(),
    providerId: text('provider_id'),
    reason: text('reason'),
    authoritySnapshotJson: text('authority_snapshot_json'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('matter_authority_verifications_history_idx').on(table.tenantId, table.matterId, table.savedAuthorityId, table.createdAt)],
);

export const workflowCheckpoints = sqliteTable(
  'workflow_checkpoints',
  {
    id: text('id').primaryKey(),
    executionId: text('execution_id').notNull(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').references(() => matters.id),
    workflowId: text('workflow_id').notNull(),
    workflowVersion: text('workflow_version').notNull(),
    source: text('source').notNull().default('INTERNAL'),
    idempotencyKey: text('idempotency_key'),
    stepId: text('step_id').notNull(),
    stepIndex: integer('step_index').notNull(),
    status: text('status').notNull(),
    stateJson: text('state_json').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('workflow_checkpoints_execution_tenant_idx').on(table.executionId, table.tenantId, table.createdAt),
    index('workflow_checkpoints_tenant_matter_idx').on(table.tenantId, table.matterId, table.createdAt),
  ],
);

export const legalTheses = sqliteTable(
  'legal_theses',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').notNull(),
    matterId: text('matter_id').notNull().references(() => matters.id),
    title: text('title').notNull(),
    statement: text('statement').notNull(),
    rationale: text('rationale'),
    issueIds: text('issue_ids').notNull(),
    factIds: text('fact_ids').notNull(),
    evidenceIds: text('evidence_ids').notNull(),
    authorityIds: text('authority_ids').notNull(),
    status: text('status').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('legal_theses_tenant_matter_updated_idx').on(table.tenantId, table.matterId, table.updatedAt)],
);

export const jurisprudenceIngestionRuns = sqliteTable(
  'jurisprudence_ingestion_runs',
  {
    id: text('id').primaryKey(),
    providerId: text('provider_id').notNull(),
    court: text('court').notNull(),
    status: text('status').notNull(),
    documentsSeen: integer('documents_seen').notNull().default(0),
    documentsPublished: integer('documents_published').notNull().default(0),
    coverageStart: text('coverage_start'),
    coverageEnd: text('coverage_end'),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    error: text('error'),
  },
  (table) => [
    index('jurisprudence_ingestion_runs_court_started_idx').on(table.court, table.startedAt),
    index('jurisprudence_ingestion_runs_status_idx').on(table.status),
  ],
);

export const jurisprudenceDocuments = sqliteTable(
  'jurisprudence_documents',
  {
    id: text('id').primaryKey(),
    court: text('court').notNull(),
    processNumber: text('process_number').notNull(),
    normalizedProcessNumber: text('normalized_process_number').notNull(),
    searchText: text('search_text').notNull(),
    searchIdentityText: text('search_identity_text').notNull(),
    searchAuthorityText: text('search_authority_text').notNull(),
    searchVector: text('search_vector').notNull(),
    contentHash: text('content_hash').notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    currentVersionId: text('current_version_id'),
    firstSeenAt: text('first_seen_at').notNull(),
    lastSeenAt: text('last_seen_at').notNull(),
    ingestionRunId: text('ingestion_run_id').notNull().references(() => jurisprudenceIngestionRuns.id),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('jurisprudence_documents_dedupe_idx').on(table.dedupeKey),
    index('jurisprudence_documents_court_idx').on(table.court),
    index('jurisprudence_documents_process_idx').on(table.court, table.normalizedProcessNumber),
    index('jurisprudence_documents_content_hash_idx').on(table.contentHash),
  ],
);

export const jurisprudenceDocumentVersions = sqliteTable(
  'jurisprudence_document_versions',
  {
    id: text('id').primaryKey(),
    documentId: text('document_id').notNull().references(() => jurisprudenceDocuments.id),
    versionNumber: integer('version_number').notNull(),
    processNumber: text('process_number').notNull(),
    processClass: text('process_class'),
    rapporteur: text('rapporteur').notNull(),
    chamber: text('chamber'),
    judgmentDate: text('judgment_date').notNull(),
    publicationDate: text('publication_date').notNull(),
    syllabus: text('syllabus').notNull(),
    fullText: text('full_text'),
    officialUrl: text('official_url'),
    providerId: text('provider_id').notNull(),
    contentHash: text('content_hash').notNull(),
    verificationStatus: text('verification_status').notNull(),
    provenanceJson: text('provenance_json').notNull(),
    sourceManifestId: text('source_manifest_id').references(() => jurisprudenceSourceManifests.id),
    publicationStatus: text('publication_status').notNull().default('PUBLISHED'),
    ingestionRunId: text('ingestion_run_id').notNull().references(() => jurisprudenceIngestionRuns.id),
    capturedAt: text('captured_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('jurisprudence_document_versions_number_idx').on(table.documentId, table.versionNumber),
    index('jurisprudence_document_versions_document_idx').on(table.documentId, table.versionNumber),
    index('jurisprudence_document_versions_manifest_idx').on(table.sourceManifestId),
  ],
);

export const jurisprudenceSourceManifests = sqliteTable(
  'jurisprudence_source_manifests',
  {
    id: text('id').primaryKey(),
    datasetId: text('dataset_id').notNull(),
    datasetTitle: text('dataset_title').notNull(),
    resourceId: text('resource_id').notNull(),
    resourceName: text('resource_name').notNull(),
    resourceUrl: text('resource_url').notNull(),
    resourceRole: text('resource_role').notNull(),
    extractionDate: text('extraction_date').notNull(),
    resourceSha256: text('resource_sha256').notNull(),
    status: text('status').notNull(),
    rawRecordCount: integer('raw_record_count').notNull().default(0),
    acceptedRecordCount: integer('accepted_record_count').notNull().default(0),
    rejectedRecordCount: integer('rejected_record_count').notNull().default(0),
    duplicateRecordCount: integer('duplicate_record_count').notNull().default(0),
    publishedRecordCount: integer('published_record_count').notNull().default(0),
    coverageStart: text('coverage_start'),
    coverageEnd: text('coverage_end'),
    warningsJson: text('warnings_json').notNull().default('[]'),
    error: text('error'),
    ingestionRunId: text('ingestion_run_id').references(() => jurisprudenceIngestionRuns.id),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
  },
  (table) => [
    index('jurisprudence_source_manifests_resource_hash_idx').on(table.resourceId, table.resourceSha256, table.status),
    index('jurisprudence_source_manifests_resource_idx').on(table.resourceId, table.extractionDate),
    index('jurisprudence_source_manifests_status_idx').on(table.status, table.startedAt),
  ],
);

export const jurisprudenceIngestionStaging = sqliteTable(
  'jurisprudence_ingestion_staging',
  {
    id: text('id').primaryKey(),
    manifestId: text('manifest_id').notNull().references(() => jurisprudenceSourceManifests.id),
    recordOrdinal: integer('record_ordinal').notNull(),
    sourceRecordId: text('source_record_id').notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    contentHash: text('content_hash').notNull(),
    documentJson: text('document_json').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('jurisprudence_ingestion_staging_manifest_ordinal_idx').on(table.manifestId, table.recordOrdinal),
    index('jurisprudence_ingestion_staging_manifest_idx').on(table.manifestId, table.recordOrdinal),
  ],
);

export const legislationVersions = sqliteTable('legislation_versions', {
  id: text('id').primaryKey(), normId: text('norm_id').notNull(), provisionId: text('provision_id').notNull(),
  versionId: text('version_id').notNull(), payloadJson: text('payload_json').notNull(),
}, (table) => [uniqueIndex('legislation_versions_identity_idx').on(table.normId, table.provisionId, table.versionId)]);

export const agenticTaskDeliveries = sqliteTable('agentic_task_deliveries', {
  id: text('id').primaryKey(), executionId: text('execution_id').notNull().references(() => agenticExecutions.id),
  conversationId: text('conversation_id').notNull().references(() => agenticConversations.id),
  tenantId: text('tenant_id').notNull(), userId: text('user_id').notNull(), contextRevision: integer('context_revision').notNull(),
  payloadJson: text('payload_json').notNull(), contentHash: text('content_hash').notNull(), draftId: text('draft_id'), versionId: text('version_id'),
  evidenceReviewJson: text('evidence_review_json'),
  editorialReviewJson: text('editorial_review_json'),
}, (table) => [uniqueIndex('agentic_task_deliveries_execution_idx').on(table.executionId)]);
