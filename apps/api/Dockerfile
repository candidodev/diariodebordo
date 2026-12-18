# Contexto de build: a raiz do repositório, porque a API usa packages/shared.
FROM node:26-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev --ignore-scripts -w @diario/api -w @diario/shared

COPY packages/shared/src packages/shared/src
COPY apps/api/src apps/api/src
COPY apps/api/drizzle apps/api/drizzle

USER node
WORKDIR /app/apps/api
EXPOSE 3333
# O Node executa TypeScript direto: não há etapa de compilação.
CMD ["node", "src/server.ts"]
