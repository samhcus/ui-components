FROM node:24-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# The full-site preview is a separate deployment target of this same repository.
# Its runtime code is the frozen download source, with framing headers adapted
# only inside this build; effects stay on the separate preview origin.
FROM node:24-alpine AS site-preview-deps
WORKDIR /app
RUN corepack enable
COPY templates/personal-site/package.json templates/personal-site/pnpm-lock.yaml templates/personal-site/pnpm-workspace.yaml templates/personal-site/.npmrc ./
RUN pnpm install --frozen-lockfile

FROM node:24-alpine AS site-preview-builder
WORKDIR /app
RUN corepack enable
COPY --from=site-preview-deps /app/node_modules ./node_modules
COPY templates/personal-site/ ./
COPY scripts/prepare-site-preview.mjs /tmp/prepare-site-preview.mjs
RUN node /tmp/prepare-site-preview.mjs /app && pnpm build

FROM node:24-alpine AS site-preview
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs
COPY --from=site-preview-builder /app/.next/standalone ./
COPY --from=site-preview-builder /app/.next/static ./.next/static
COPY --from=site-preview-builder /app/public ./public
RUN chown -R nextjs:nextjs /app
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
RUN mkdir -p /app/data && chown -R nextjs:nextjs /app
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
