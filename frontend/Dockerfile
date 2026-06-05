# === Stage 1: Build ===
FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json ./
RUN npm install

COPY . .
RUN npm run build

# === Stage 2: Nginx ===
FROM nginx:1.27-alpine

# Copy built frontend
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx config template (supports $BACKEND_URL env var via envsubst)
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY nginx-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 80

CMD ["/docker-entrypoint.sh"]
