#!/bin/bash
set -e

echo "🚀 VendoManager - Iniciando..."

# Parse DATABASE_URL using Python to extract connection details
if [ -n "$DATABASE_URL" ]; then
    echo "⏳ Parseando DATABASE_URL..."
    DB_HOST=$(python -c "import os,sys; from urllib.parse import urlparse; u=urlparse(os.environ['DATABASE_URL']); print(u.hostname or 'localhost')")
    DB_PORT=$(python -c "import os,sys; from urllib.parse import urlparse; u=urlparse(os.environ['DATABASE_URL']); print(u.port or 5432)")
    DB_USER=$(python -c "import os,sys; from urllib.parse import urlparse; u=urlparse(os.environ['DATABASE_URL']); print(u.username or 'postgres')")
    echo "   → Host: $DB_HOST, Port: $DB_PORT, User: $DB_USER"
fi
DB_HOST=${DB_HOST:-${PGHOST:-localhost}}
DB_PORT=${DB_PORT:-${PGPORT:-5432}}
DB_USER=${DB_USER:-${PGUSER:-vendomanager}}

# Esperar PostgreSQL (con timeout de 30s)
echo "⏳ Esperando PostgreSQL en $DB_HOST:$DB_PORT..."
TIMEOUT=30
COUNT=0
while ! pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" > /dev/null 2>&1; do
    COUNT=$((COUNT + 1))
    if [ $COUNT -ge $TIMEOUT ]; then
        echo "⚠️ Timeout esperando PostgreSQL, intentando continuar..."
        break
    fi
    sleep 1
done
echo "✅ PostgreSQL disponible"

# Esperar Redis (con timeout)
echo "⏳ Esperando Redis..."
if [ -n "$REDIS_URL" ]; then
    COUNT=0
    while ! redis-cli -u "$REDIS_URL" ping > /dev/null 2>&1; do
        COUNT=$((COUNT + 1))
        if [ $COUNT -ge $TIMEOUT ]; then
            echo "⚠️ Timeout esperando Redis, intentando continuar..."
            break
        fi
        sleep 1
    done
else
    COUNT=0
    while ! redis-cli -h "${REDIS_HOST:-localhost}" -p "${REDIS_PORT:-6379}" ping > /dev/null 2>&1; do
        COUNT=$((COUNT + 1))
        if [ $COUNT -ge $TIMEOUT ]; then
            echo "⚠️ Timeout esperando Redis, intentando continuar..."
            break
        fi
        sleep 1
    done
fi
echo "✅ Redis disponible"

# Migraciones
echo "📦 Ejecutando migraciones..."
python manage.py migrate --noinput --settings=config.settings.production

# Seed data (solo si las tablas están vacías)
USER_COUNT=$(python manage.py shell -c "from django.contrib.auth import get_user_model; print(get_user_model().objects.count())" --settings=config.settings.production 2>/dev/null || echo "0")
if [ "$USER_COUNT" = "0" ]; then
    echo "🌱 Poblando base de datos con datos iniciales..."
    python manage.py seed_data --settings=config.settings.production
fi

# Static files
echo "📁 Recopilando archivos estáticos..."
python manage.py collectstatic --noinput --clear --settings=config.settings.production

# Crear superuser desde variables de entorno (opcional)
if [ -n "$DJANGO_SUPERUSER_USERNAME" ] && [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then
    echo "👤 Creando/actualizando superusuario..."
    python manage.py shell -c "
from django.contrib.auth import get_user_model
User = get_user_model()
if not User.objects.filter(username='$DJANGO_SUPERUSER_USERNAME').exists():
    User.objects.create_superuser(
        username='$DJANGO_SUPERUSER_USERNAME',
        email='${DJANGO_SUPERUSER_EMAIL:-admin@vendomanager.cl}',
        password='$DJANGO_SUPERUSER_PASSWORD',
        rol='admin'
    )
    print('Superusuario creado')
else:
    user = User.objects.get(username='$DJANGO_SUPERUSER_USERNAME')
    user.set_password('$DJANGO_SUPERUSER_PASSWORD')
    user.rol = 'admin'
    user.save()
    print('Superusuario actualizado')
" --settings=config.settings.production
fi

echo "✅ Inicio completado. Iniciando servidor..."
exec "$@"
