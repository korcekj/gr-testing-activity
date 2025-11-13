module.exports = {
    exit: true,
    bail: false,
    require: ['./tests/global.ts'],
    parallel: true,
    jobs: 2,
    timeout: 30000,
    reporter: 'dot',
    spec: [
        './apps/backend/tests/cases/**/*.test.ts',
        './apps/scheduler/tests/cases/**/*.test.ts',
        './packages/shared/tests/cases/**/*.test.ts'
    ]
}
