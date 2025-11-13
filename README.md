## Testing Playground

This repository is a controlled playground where the backend team can focus solely on writing automated tests for three core codebases:

- `apps/backend`
- `apps/scheduler`
- `packages/shared`

Each of these areas already exposes a `tests/cases` directory. Your job is to add meaningful coverage there so we can review different testing styles, align on conventions, and extract a shared set of best practices.

### Why This Exists

- Collect real examples of how we naturally approach unit and integration scenarios.
- Compare naming schemes, and test structure preferences.
- Identify pain points in the current setup.

### Expectations

- Keep changes isolated to test files (or fixtures/mocks required by those tests). No production code refactors unless absolutely necessary and explicitly discussed.
- Write the tests exactly the way you currently do in your live projects - no AI assistance. We want an authentic snapshot of your personal workflow and decision-making.
- Feel free to leave inline comments or PR notes describing how you *wish* you could write tests (or why you do not do it that way today). Capture the constraints or trade-offs that hold you back.

### Getting Started

1. **Install dependencies**
	```bash
	npm install
	```
2. **Run database and redis (in docker)**
	```bash
	docker compose up
	```
3. **Run the tests**
	```bash
	npm run test
	```

### Running Services Locally

1. **Sync database state** (runs migrations and seeds)
	```bash
	npm run db-sync
	npm run db-sync-custom -- --seed:test
	```
2. **Start the desired service**
	```bash
	npm run start:backend
	# or
	npm run start:scheduler
	```

> You can run both scripts in separate terminals if you need the backend API and scheduler processors active at the same time.

Thanks for contributing - your test suites will shape the conventions we adopt moving forward.
