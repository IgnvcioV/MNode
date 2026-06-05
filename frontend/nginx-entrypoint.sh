#!/bin/sh
# Custom entrypoint: only substitute our custom variables (not nginx's $host, $remote_addr, etc.)
echo "🔧 Configurando nginx con PORT=${PORT:-80} y BACKEND_URL=${BACKEND_URL}..."
envsubst '$PORT $BACKEND_URL' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf
echo "✅ nginx configurado. Iniciando..."
exec nginx -g 'daemon off;'
