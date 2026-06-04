.PHONY: help install migrate seed run-backend run-frontend docker-up docker-down test lint deploy

help:
	@echo "VendoManager - Comandos disponibles"
	@echo "-----------------------------------"
	@echo "Desarrollo:"
	@echo "  make install          Instalar dependencias (backend + frontend)"
	@echo "  make migrate          Ejecutar migraciones"
	@echo "  make seed             Poblar BD con datos de prueba"
	@echo "  make run-backend      Iniciar servidor Django dev"
	@echo "  make run-frontend     Iniciar servidor Vite dev"
	@echo "  make docker-up        Iniciar con Docker Compose"
	@echo "  make docker-down      Detener Docker Compose"
	@echo "  make test             Ejecutar tests"
	@echo "  make lint             Ejecutar linters"
	@echo ""
	@echo "Producción:"
	@echo "  make build-backend    Construir imagen Docker backend"
	@echo "  make build-frontend   Construir imagen Docker frontend"
	@echo "  make deploy           Deploy a Railway (requiere RAILWAY_TOKEN)"

install:
	cd backend && pip install -r requirements/development.txt
	cd frontend && npm install

migrate:
	cd backend && python manage.py migrate --settings=config.settings.development

seed: migrate
	cd backend && python manage.py seed_data --settings=config.settings.development

run-backend:
	cd backend && python manage.py runserver --settings=config.settings.development

run-frontend:
	cd frontend && npm run dev

docker-up:
	docker compose up -d --build

docker-down:
	docker compose down

build-backend:
	docker build -t vendomanager-backend:latest ./backend

build-frontend:
	docker build -t vendomanager-frontend:latest ./frontend

deploy:
	@echo "Deploy a Railway..."
	@echo "1. Asegúrate de tener RAILWAY_TOKEN configurado"
	@echo "2. railway login --token \$$RAILWAY_TOKEN"
	@echo "3. railway up --service vendomanager-backend --detach"
	@echo "4. railway up --service vendomanager-celery --detach"
	@echo "5. railway up --service vendomanager-frontend --detach"
	@echo ""
	@echo "O push a main/master para deploy automático vía GitHub Actions!"

test:
	cd backend && python manage.py test --settings=config.settings.development

lint:
	cd backend && flake8 apps/ --max-line-length=120
	cd frontend && npx tsc --noEmit
