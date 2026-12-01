default: help

# Fail fast when the shell's Node is not the one in .nvmrc (e.g. a terminal opened
# before nvm switched): npm would only warn and tests may fail in odd ways.
NODE_FREE_TARGETS := default help apk apk-install icons clean
ifneq ($(filter-out $(NODE_FREE_TARGETS),$(MAKECMDGOALS)),)
REQUIRED_NODE := $(shell cat .nvmrc)
CURRENT_NODE := $(shell node -p 'process.versions.node.split(".")[0]' 2>/dev/null)
ifneq ($(CURRENT_NODE),$(REQUIRED_NODE))
$(error Node $(REQUIRED_NODE) required, current: $(or $(CURRENT_NODE),none). Run `nvm use` in this folder)
endif
endif

help: ## Display available commands
	@grep -hE '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install all dependencies
	npm install

start: ## Start the dev server (http://localhost:4250)
	npm run dev

start-lan: ## Start the dev server reachable from a phone on the same network
	npm run dev -- --host

build: ## Build the web app for production (dist/)
	npm run build

preview: build ## Preview the production build locally
	npm run preview

lint: ## Run ESLint
	npm run lint

knip: ## Find unused files, exports and dependencies
	npm run knip

format: ## Format code with Prettier
	npm run format

format-check: ## Check formatting with Prettier
	npm run format:check

typecheck: ## Run the TypeScript type checker
	npm run typecheck

test: ## Run unit and component tests
	npm run test

test-watch: ## Run tests in watch mode
	npm run test:watch

test-coverage: ## Run tests with a coverage report
	npm run test:coverage

test-e2e: ## Run e2e tests (Playwright, mobile viewport, one worker)
	npx playwright install chromium
	npm run test:e2e

screenshots: ## Refresh the README's screenshots (docs/images/) from the e2e fake data
	README_SHOTS=docs/images npx playwright test tests/e2e/readme.spec.ts

fix: format lint ## Format and lint all code

check: build lint knip format-check test ## Run all checks (build with its type check, lint, knip, format, unit and component tests)
	@echo "All checks passed!"

# The release key and its password, kept out of the repository (see README).
# versionCode = minutes since 2026-01-01: higher on every build, so a new APK
# always replaces the installed one (a same versionCode may be left in place,
# a lower one is refused). Shown in the settings with the build time.
VERSION_EPOCH := 1767225600
KEYSTORE ?= $(HOME)/.android-keys/mlogistic-release.jks
KEYSTORE_PASSWORD_FILE ?= $(HOME)/.android-keys/mlogistic-release.password

apk: ## Build the signed APK in Docker (no Android tooling on the host) -> build/mlogistic.apk
	@test -f "$(KEYSTORE)" || { echo "Release key missing: $(KEYSTORE) (see README, Android)"; exit 1; }
	@test -f "$(KEYSTORE_PASSWORD_FILE)" || { echo "Key password missing: $(KEYSTORE_PASSWORD_FILE) (see README, Android)"; exit 1; }
	DOCKER_BUILDKIT=1 docker build -f Dockerfile.android --target export --output type=local,dest=build \
		--secret id=keystore,src="$(KEYSTORE)" \
		--secret id=keystore_password,src="$(KEYSTORE_PASSWORD_FILE)" \
		--build-arg VERSION_CODE=$$(( ($$(date +%s) - $(VERSION_EPOCH)) / 60 )) \
		--build-arg BUILD_TIME="$$(date '+%d/%m/%Y %H:%M')" \
		--build-arg VERSION_NAME=$$(git describe --tags --always --dirty) $(APK_DOCKER_FLAGS) .
	@echo "APK: build/mlogistic.apk"

apk-install: ## Install the APK on a phone connected to adb (USB or wireless debugging)
	adb install -r build/mlogistic.apk

icons: ## Render design/app-icon*.svg for Android and the web (needs ImageMagick)
	scripts/icons.sh

clean: ## Remove build artifacts and dependencies
	rm -rf dist build node_modules

.PHONY: help install start start-lan build preview lint knip format format-check typecheck test test-watch test-coverage test-e2e fix check apk apk-install icons clean
