# test

Generate or update integration tests for the specified file(s) following the project's testing standards.

## Usage

```
/test @file1 @file2 ...
```

Example:

```
/test @apps/backend/src/api/web/users/get.users.ts
```

## What This Command Does

1. **Analyzes the specified workflow file(s)** - Examines endpoints, request/response schemas, and business logic
2. **Creates or updates test files** - Places test files next to the tested file with `.test.ts` suffix
3. **Follows testing guidelines** - Applies patterns from `.cursor/rules/testing.mdc`
4. **Does NOT run tests** - You must manually run tests after reviewing

## Test Creation Process

When generating tests, the AI will:

### 1. Analyze the Target File

- Identify the endpoint path and HTTP method
- Extract `requestSchema` and `responseSchema` from the workflow
- Understand query parameters, validation rules, and business logic
- Identify any special ordering, filtering, or pagination logic

### 2. Structure Tests (Negative → Positive)

Create test groups in this order:

- **Validation Errors** - Test invalid inputs (400 responses)
- **Empty Results** - Test valid requests returning no data (200 with empty arrays)
- **Successful Requests** - Test happy paths (200 with data)

### 3. Generate Essential Tests Only

Focus on:

- ✅ Key validation failures
- ✅ Core workflow logic (search, filter, ordering)
- ✅ Response schema validation
- ✅ Essential business rules

Avoid over-testing:

- ❌ Every possible parameter combination
- ❌ Multiple tests for similar concepts
- ❌ Property existence/type checks (schema validates these)
- ❌ Format validations covered by schema (ISO dates, country codes)

### 4. Use Appropriate Test Data

- **Check global seed data first** - Use existing seeded data when possible
- **Create local test data only when needed** - For specific test scenarios requiring controlled values
- **Minimal test data** - Create 1-2 users for most tests, only more if truly necessary

### 5. Follow Code Patterns

**Endpoint definition:**

```typescript
// Future-proof endpoint builder - can be extended with parameters (e.g., userID)
// Example: const endpoint = (userID: string) => `/api/web/users/${userID}`
const endpoint = () => '/api/web/users'
```

**Request structure (split response and status):**

```typescript
const response = await request(app).get(endpoint()).query({ limit: 2 })

expect(response.status).to.equal(200)
// Don't check properties already validated by schema:
// ❌ BAD: expect(response.body).to.have.property('users')
// ❌ BAD: expect(user.id).to.be.a('string')
// ✅ GOOD: Let schema validation handle structure/types
```

**Schema validation:**

```typescript
const validation = responseSchema.validate(response.body)
expect(validation.error).to.be.equal(undefined)

// Schema already validates:
// - Property existence
// - Data types
// - Format constraints (UUID, ISO dates, country codes, etc.)
// Don't duplicate these checks!
```

**Cleanup (soft delete only):**

```typescript
after(async () => {
	const { User } = appModels
	await User.destroy({ where: { id: testUsers.map((u) => u.id) } })
})
```

### 6. Keep Tests Maintainable

- Remove unnecessary comments
- Keep only non-obvious comments explaining business logic
- Use TypeScript types properly
- **Don't check what schema already validates** (property existence, types, formats)
- **Don't test scenarios that hit different endpoints** (e.g., empty URL params)
- Focus on actual business logic and behavior

## Target Test Count

Aim for **10-15 tests total** per endpoint:

- 3-5 validation error tests
- 2 empty result tests
- 5-8 successful request tests

Keep it focused and essential!

## After Test Generation

The AI will:

1. ✅ Create/update the test file next to the workflow file
2. ✅ Ensure no linter errors
3. ✅ Provide a summary of tests created/updated
4. ❌ **NOT run the tests** - You run them manually with `npm test`

## Manual Test Execution

After reviewing the generated tests, run them manually:

```bash
# Run all tests
npm test

# Run specific test file
npm test -- --grep "GET /api/web/users"

# Run with coverage
npm run test:coverage
```

## Important Notes

- Tests use global setup from `tests/global.ts` (database, Redis, seeds)
- Always use `generateFakeUUID()` for test data IDs
- Never use `force: true` for deletes (respects database triggers)
- **Schema validation is your friend - don't duplicate its work**
- **Don't test property existence, types, or formats - schema validates these**
- Focus on behavior and business logic, not implementation details
- **Mocha functions (describe, it, before, after) are global - don't import them**
- **Use functional assertions only** - `.to.be.equal()` not `.to.be.null`

## CRITICAL: Verify Implementation Before Generating Tests

**The AI MUST verify the actual implementation before generating tests:**

### 1. 🚨 ALWAYS READ REQUEST SCHEMA FIRST (MOST IMPORTANT!)

**Schema validation happens BEFORE business logic validation!**

❌ Never assume what data format is accepted
✅ **ALWAYS read the `requestSchema` and all referenced Joi schemas first**

```typescript
// CRITICAL: Check these in order:
// 1. Read requestSchema from the workflow file
// 2. Read all imported Joi schema definitions
// 3. Check regex patterns used in schemas
// 4. Understand what formats are accepted

// Example: phoneRequestResponseSchema uses phoneRegex
export const phoneRequestResponseSchema = Joi.string().pattern(phoneRegex).max(20)

// phoneRegex = /^\d+$/ → Only digits allowed, NO + or special characters!
// ❌ WRONG: phone: '+421912345678' → 400 (schema validation fails)
// ✅ RIGHT: phone: '421912345678' → 200 or business logic validation (409)
```

**Understanding the validation flow:**

```
Request → Schema Validation (400) → Business Logic (4xx/5xx) → Success (200)
          ↑ Joi schemas           ↑ validatePhones, validateFiles, etc.
```

**Critical schemas to check:**

- `emailSchema` - What email formats are accepted?
- `phoneRequestResponseSchema` - What phone formats (digits only? with +?)
- `countryCodeRequestResponseSchema` - Length and case requirements
- UUID fields - Must be valid UUID format
- String fields - Max length, trim, lowercase requirements
- Number fields - Min/max values, integer only?
- Enum fields - What values are valid?

### 2. Check Actual Status Codes

❌ Never assume status codes
✅ Always check validator error-building functions

```typescript
// buildValidatePhonesError() → 409, not 400!
// buildValidateFilesError() → 404 or 409
```

### 3. Verify Data Transformations

❌ Never assume input equals stored data
✅ Always check for transformations

```typescript
// Phone normalization: '421912345678' → '912345678'
// Tests must expect transformed values
```

### 4. Verify Test Data Availability

❌ Never assume seed data exists
✅ Always check `packages/shared/src/db/seeders/test/*.ts`

```typescript
// Create custom test data when seed data is insufficient
// Example: files with wrong category must be created explicitly
```

**AI Pre-Generation Checklist:**

- [ ] **READ REQUEST SCHEMA AND ALL REFERENCED JOI SCHEMAS** (MOST IMPORTANT!)
- [ ] Check regex patterns used in schema validations
- [ ] Understand validation flow (schema 400 → business logic 4xx)
- [ ] Read validator functions for actual status codes
- [ ] Check for data transformations
- [ ] Verify seed data availability

## Example Output

After running `/test @apps/backend/src/api/web/users/get.users.ts`, you'll get:

```
Created: apps/backend/src/api/web/users/get.users.test.ts

Test Summary:
✓ 5 validation error tests
✓ 2 empty result tests
✓ 8 successful request tests
─────────────────────────
✓ 15 tests total

Next steps:
1. Review the generated tests
2. Run: npm test
3. Adjust if needed based on actual behavior
```

## Updating Existing Tests

If a test file already exists, the AI will:

- Analyze what's changed in the workflow
- Update affected tests
- Add new tests for new functionality
- Preserve existing tests that are still relevant
- Maintain the same structure and patterns
