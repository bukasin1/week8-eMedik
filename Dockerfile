# Single-origin production image: the API serves the built React app.
ARG NODE_IMAGE=node:22-alpine
FROM ${NODE_IMAGE} AS build
WORKDIR /app
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @emedik/api --filter @emedik/web build \
 && pnpm --filter @emedik/api deploy --prod --legacy /out \
 && cp -r apps/api/dist apps/api/prisma /out/ \
 && cp -r apps/web/dist /out/web \
 && cd /out && ./node_modules/.bin/prisma generate

FROM ${NODE_IMAGE}
WORKDIR /app
ENV NODE_ENV=production PORT=4000 WEB_DIST_DIR=/app/web
COPY --from=build /out .
EXPOSE 4000
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/server.js"]
