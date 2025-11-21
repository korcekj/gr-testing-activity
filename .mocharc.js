module.exports = {
	exit: true,
	bail: false,
	require: ['./tests/global.ts'],
	parallel: true,
	jobs: 2,
	timeout: 30000,
	reporter: 'dot',
	spec: ['./apps/backend/src/**/*.test.ts', './apps/scheduler/src/**/*.test.ts', './packages/shared/src/**/*.test.ts']
}
