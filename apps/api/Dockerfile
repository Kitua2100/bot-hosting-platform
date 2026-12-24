FROM node:22-bookworm-slim AS build
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/db/package.json packages/db/package.json
RUN pnpm install --filter @botnexa/api... --no-frozen-lockfile
COPY apps/api apps/api
RUN pnpm --filter @botnexa/api build
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=staging PORT=8787
WORKDIR /app
RUN groupadd --system --gid 10001 botnexa && useradd --system --uid 10001 --gid botnexa botnexa
COPY --from=build --chown=botnexa:botnexa /workspace/node_modules ./node_modules
COPY --from=build --chown=botnexa:botnexa /workspace/apps/api/dist ./dist
COPY --from=build --chown=botnexa:botnexa /workspace/apps/api/package.json ./package.json
USER botnexa
EXPOSE 8787
CMD ["node","dist/server.js"]
