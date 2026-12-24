# Tessera site commands. `make` alone lists them.
PORT ?= 8766

.DEFAULT_GOAL := help
.PHONY: help install build build-fast serve docs-dev import-docs update-runtime update-viewer update-studio clean

help: ## List the commands
	@if [ -t 1 ] && [ -z "$$NO_COLOR" ]; then \
	  b=$$(printf '\033[1m'); c=$$(printf '\033[36m'); y=$$(printf '\033[33m'); d=$$(printf '\033[2m'); r=$$(printf '\033[0m'); \
	fi; \
	printf '\n%sTessera site%s  %smake <command> [VARIABLE=value]%s\n' "$$b" "$$r" "$$d" "$$r"; \
	awk -v b="$$b" -v c="$$c" -v y="$$y" -v r="$$r" -F':.*## ' \
	  '/^##@/{printf "\n%s%s%s%s\n", b, y, substr($$0,5), r} /^[a-z-]+:.*## /{printf "  %s%-15s%s %s\n", c, $$1, r, $$2}' $(firstword $(MAKEFILE_LIST)); \
	printf '\n%s%sVariables%s\n' "$$b" "$$y" "$$r"; \
	printf "  $$c%-15s$$r %s\n" PORT "of serve ($(PORT))"; \
	printf '\n%sExample%s  make serve PORT=9000\n\n' "$$d" "$$r"

##@ Develop
install: ## Install the docs dependencies (npm ci)
	cd docs && npm ci

docs-dev: ## Docs dev server with hot reload
	cd docs && npm run dev

serve: build-fast ## Serve dist/ on http://127.0.0.1:PORT/
	cd dist && python3 -m http.server $(PORT) --bind 127.0.0.1

##@ Build
build: ## Build the docs, then assemble the site into dist/
	./scripts/build.sh

build-fast: ## Assemble dist/ without rebuilding the docs
	./scripts/build.sh --no-docs

##@ Content
import-docs: ## Import the developer docs of the three repos (commit afterwards)
	python3 docs/tools/import-dev-docs.py

update-runtime: ## Rebuild the viewer (engine) and the web Studio (studio) into runtime/ (needs the full Tessera folder)
	./scripts/update-runtime.sh all

update-viewer: ## Rebuild only the viewer, from tessera-engine
	./scripts/update-runtime.sh viewer

update-studio: ## Rebuild only the web Studio, from tessera-studio (runtime/studio)
	./scripts/update-runtime.sh studio

##@ Clean
clean: ## Remove dist/ and the generated docs files
	rm -rf dist docs/dist docs/.astro
