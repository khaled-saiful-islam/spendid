.DEFAULT_GOAL := help
COMPOSE := docker compose
NODE_RUN := $(COMPOSE) run --rm --no-deps deps

.PHONY: help env up down restart logs ps sh-api install check fix typecheck test coverage deploy e2e phone-url demo digests db-generate reset

help: ## Show commands
	@grep -E '^[a-z0-9-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-10s %s\n", $$1, $$2}'

env: ## Create .env from .env.example if missing, and give it its own receipt key
	@test -f .env || (cp .env.example .env && echo "Created .env")
	@if grep -q '^RECEIPT_ENCRYPTION_KEY=$$' .env; then \
	  key=$$(openssl rand -base64 32) && \
	  sed -i.bak "s|^RECEIPT_ENCRYPTION_KEY=.*|RECEIPT_ENCRYPTION_KEY=$$key|" .env && rm -f .env.bak && \
	  echo "Made a receipt key in .env"; \
	fi

up: env ## Start everything (installs deps on first run)
	$(COMPOSE) up -d --build
	@echo ""
	@echo "  Spendid    http://localhost:8600"
	@echo "  API        http://localhost:8601/api/health"
	@echo "  Mailpit    http://localhost:8604"

down: ## Stop everything (keeps data)
	$(COMPOSE) down

restart: ## Restart Node services
	$(COMPOSE) restart api worker web

logs: ## Follow logs (make logs s=api)
	$(COMPOSE) logs -f --tail=100 $(s)

ps: ## Show containers
	$(COMPOSE) ps

sh-api: ## Shell inside the API container
	$(COMPOSE) exec api sh

install: ## Reinstall dependencies after editing a package.json (pauses Node services to save memory)
	$(COMPOSE) stop web worker api
	$(NODE_RUN) pnpm install --no-frozen-lockfile --child-concurrency=1 --network-concurrency=3
	$(COMPOSE) start api worker web

check: ## Lint + format check (Biome)
	$(NODE_RUN) pnpm check

fix: ## Auto-fix lint + format
	$(NODE_RUN) pnpm fix

typecheck: ## Type-check every package
	$(NODE_RUN) pnpm typecheck

test: ## Run unit + API tests
	$(NODE_RUN) pnpm test

coverage: ## Unit + API tests with a coverage summary per package
	$(NODE_RUN) pnpm coverage

deploy: ## Build, copy and start production on the server in .env.deploy (see docs/deploy.md)
	./scripts/deploy.sh

phone-url: ## The address to open Spendid on a phone on the same Wi-Fi
	@ip=$$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || hostname -I 2>/dev/null | awk '{print $$1}'); \
	echo "On your phone (same Wi-Fi): http://$$ip:8600"; \
	echo "Once: add EXTRA_ORIGINS=http://$$ip:8600 to .env, then: docker compose restart api"

e2e: ## Browser + accessibility tests at phone and desktop sizes (needs `make up`; runs on the host)
	cd e2e && pnpm install --ignore-workspace --frozen-lockfile && pnpm exec playwright install chromium && pnpm exec playwright test

demo: ## Create demo people: maya (set up) and adam (new) — password demo1234
	$(COMPOSE) exec api pnpm --filter @spendid/api run demo

digests: ## Send someone's digest emails now (make digests u=maya)
	$(COMPOSE) exec api pnpm --filter @spendid/api run digests $(u)

db-generate: ## Create a migration after editing packages/db/src/schema
	$(NODE_RUN) pnpm --filter @spendid/db generate

reset: ## DANGER: stop and delete all data volumes
	@read -p "Delete ALL Spendid data? [y/N] " ok && [ "$$ok" = "y" ]
	$(COMPOSE) down -v
