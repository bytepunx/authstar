# Multi-stage Node/TypeScript build, following the shape of portcullis's cargo-chef Dockerfile
# (separate stages for building vs. the slim runtime image) adapted to npm/tsc: a `build` stage
# compiles `src/` to `dist/` via `tsc` (package.json's `build` script), a `prod-deps` stage
# installs only production `dependencies` (no devDependencies -- vitest, testcontainers, tsx,
# typescript itself never ship), and the final runtime stage assembles just `dist/` + production
# `node_modules` + `package.json` on top of a slim base, running as the image's built-in
# non-root `node` user.

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-slim AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./

USER node
EXPOSE 3000
# The image's entrypoint is the restart supervisor (src/restart-supervisor.ts, ADR-0121), as
# PID 1. It runs the real server, dist/server.js, as a child and starts it again when it exits
# for a signet restart, so the container never exits for one and the kubelet never backs off
# (I-0062); any other exit ends the container with the server's code.
# The server listens on PORT (default 3000). With SIGNET_ADDR set it fetches its config and
# secrets bundle from signet at startup (src/server.ts); without it, it reads plain env vars
# (src/lib/config.ts's loadEnvConfig). No config or secret values are baked into the image.
CMD ["node", "dist/restart-supervisor.js"]
