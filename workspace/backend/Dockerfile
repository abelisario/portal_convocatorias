# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Copiar archivos de configuracion del workspace raiz
COPY package.json package-lock.json tsconfig.base.json ./
COPY backend/package.json backend/tsconfig.json ./backend/

# Instalar solo dependencias de produccion en backend
RUN npm ci --workspace=backend --omit=dev

# Copiar codigo fuente
COPY backend/src ./backend/src

# Compilar TypeScript
RUN npm run build --workspace=backend

# Stage 2: Runtime
FROM node:22-alpine AS runtime

WORKDIR /app

# Copiar solo lo necesario del builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/package.json ./

# Usuario no-root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3000

ENV NODE_ENV=production

CMD ["node", "dist/index.js"]