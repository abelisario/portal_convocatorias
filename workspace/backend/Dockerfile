# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Copiar archivos de configuracion del workspace raiz
COPY package.json package-lock.json tsconfig.base.json ./
COPY backend/package.json backend/tsconfig.json ./backend/
COPY frontend/package.json ./frontend/

# Instalar TODAS las dependencias (raiz + workspaces incluidos)
# npm ci necesita los package.json de todos los workspaces
RUN npm ci

# Copiar codigo fuente del backend
COPY backend/src ./backend/src

# Compilar TypeScript
RUN npm run build --workspace=backend

# Stage 2: Production deps (limpias, sin dev)
FROM node:22-alpine AS deps

WORKDIR /app

COPY backend/package.json ./
COPY --from=builder /app/node_modules ./node_modules

# Podar devDependencies
RUN npm prune --omit=dev

# Stage 3: Runtime
FROM node:22-alpine AS runtime

WORKDIR /app

# Copiar solo node_modules de produccion
COPY --from=deps /app/node_modules ./node_modules

# Copiar compilado
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/package.json ./

# Usuario no-root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3000

ENV NODE_ENV=production

HEALTHCHECK --interval=15s --timeout=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

CMD ["node", "dist/index.js"]