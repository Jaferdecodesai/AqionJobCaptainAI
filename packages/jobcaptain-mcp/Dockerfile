# syntax=docker/dockerfile:1
# Build from the repository root:
#   docker build -f packages/jobcaptain-mcp/Dockerfile -t jobcaptain-mcp .

FROM node:20-alpine AS deps
WORKDIR /app
COPY packages/jobcaptain-mcp/package.json ./
RUN npm install

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY packages/jobcaptain-mcp/package.json packages/jobcaptain-mcp/tsconfig.json packages/jobcaptain-mcp/tsconfig.build.json ./
COPY packages/jobcaptain-mcp/src ./src
COPY packages/jobcaptain-mcp/scripts ./scripts
COPY packages/jobcaptain-mcp/templates ./templates
COPY skills ./skills
RUN npm run build && node scripts/build-skill-zip.mjs

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY packages/jobcaptain-mcp/package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY packages/jobcaptain-mcp/templates ./templates
COPY skills ./skills
USER node
ENTRYPOINT ["node", "dist/index.js"]
