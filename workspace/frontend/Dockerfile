# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY frontend/package.json frontend/tsconfig.json frontend/vite.config.ts frontend/vitest.config.ts ./frontend/
COPY frontend/index.html ./frontend/
COPY frontend/src ./frontend/src

RUN npm ci --workspace=frontend
RUN npm run build --workspace=frontend

# Stage 2: Serve with nginx
FROM nginx:1.27-alpine AS runtime

COPY --from=builder /app/frontend/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]