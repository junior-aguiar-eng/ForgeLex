FROM node:22-bookworm-slim AS build

ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_FORGELEX_CASE_WORKSPACE_ENABLED=false
ARG VITE_FORGELEX_SAVED_RESEARCH_ENABLED=false
ARG VITE_FORGELEX_AGENTIC_WORKSPACE_ENABLED=false
ARG VITE_FORGELEX_DESK_SHELL=false
ARG VITE_FORGELEX_LEGAL_DESK=false
ARG VITE_FORGELEX_ATTACHMENTS_ENABLED=false
ARG VITE_FORGELEX_MATTER_CHIPS_ENABLED=false
ARG VITE_FORGELEX_OCR_ENABLED=false
ARG VITE_FORGELEX_THEME=classico
ARG VITE_FORGELEX_PUBLIC_MODEL=false
ARG VITE_PUBLIC_ORIGIN=https://nexojuris.ia.br
ARG EXPECTED_SUPABASE_PROJECT_REF

ENV VITE_SUPABASE_URL=${VITE_SUPABASE_URL} \
    VITE_SUPABASE_PUBLISHABLE_KEY=${VITE_SUPABASE_PUBLISHABLE_KEY} \
    EXPECTED_SUPABASE_PROJECT_REF=${EXPECTED_SUPABASE_PROJECT_REF} \
    VITE_FORGELEX_CASE_WORKSPACE_ENABLED=${VITE_FORGELEX_CASE_WORKSPACE_ENABLED} \
    VITE_FORGELEX_SAVED_RESEARCH_ENABLED=${VITE_FORGELEX_SAVED_RESEARCH_ENABLED} \
    VITE_FORGELEX_AGENTIC_WORKSPACE_ENABLED=${VITE_FORGELEX_AGENTIC_WORKSPACE_ENABLED} \
    VITE_FORGELEX_DESK_SHELL=${VITE_FORGELEX_DESK_SHELL} \
    VITE_FORGELEX_LEGAL_DESK=${VITE_FORGELEX_LEGAL_DESK} \
    VITE_FORGELEX_ATTACHMENTS_ENABLED=${VITE_FORGELEX_ATTACHMENTS_ENABLED} \
    VITE_FORGELEX_MATTER_CHIPS_ENABLED=${VITE_FORGELEX_MATTER_CHIPS_ENABLED} \
    VITE_FORGELEX_OCR_ENABLED=${VITE_FORGELEX_OCR_ENABLED} \
    VITE_FORGELEX_THEME=${VITE_FORGELEX_THEME} \
    VITE_FORGELEX_PUBLIC_MODEL=${VITE_FORGELEX_PUBLIC_MODEL} \
    VITE_PUBLIC_ORIGIN=${VITE_PUBLIC_ORIGIN}

RUN corepack enable && corepack prepare pnpm@11.19.0 --activate

WORKDIR /src

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json vitest.config.ts ./
COPY patches ./patches
COPY apps ./apps
COPY packages ./packages
COPY scripts/validate-production-web-build.mjs ./scripts/validate-production-web-build.mjs

RUN pnpm install --frozen-lockfile
RUN node scripts/validate-production-web-build.mjs --config
RUN pnpm build
RUN node scripts/validate-production-web-build.mjs --dist apps/web/dist
RUN pnpm --filter @forgelex/api deploy --prod /runtime
RUN find /runtime/node_modules/.pnpm -path '*/node_modules/@forgelex/*/src' -type d -prune -exec rm -rf '{}' +

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0 \
    FORGELEX_WEB_ROOT=/app/web

WORKDIR /app

COPY --from=build --chown=node:node /runtime ./api
COPY --from=build --chown=node:node /src/apps/web/dist ./web

USER node
EXPOSE 8080

CMD ["node", "api/dist/server.js"]
