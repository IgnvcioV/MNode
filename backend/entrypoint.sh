#!/bin/bash
set -e

echo "🚀 VendoManager - Iniciando..."

# Esperar a que PostgreSQL esté disponible
echo "⏳ Esperando PostgreSQL..."
while ! pg_isready -h "$DB_HOST" -p "${DB_PORT:-5432}" -U "$DB_USER" > /dev/null 2>&1; do
    sleep 1
done
echo "✅ PostgreSQL disponible"

# Esperar a que Redis esté disponible
echo "⏳ Esperando Redis..."
while ! redis-cli -h "$REDIS_HOST" -p "${REDIS_PORT:-6379}" ping > /dev/null 2>&1; do
    sleep 1
done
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
