.PHONY: db api web test migrate

db:
	docker compose up -d db

migrate:
	cd apps/api && alembic upgrade head

api:
	cd apps/api && uvicorn app.main:app --reload --port 8000

web:
	pnpm --filter web dev

test:
	cd apps/api && pytest -q
