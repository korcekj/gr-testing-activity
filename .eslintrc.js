module.exports = {
	extends: ['@goodrequest/eslint-config-typescript'],
	plugins: ['deprecation'],
	parserOptions: {
		project: 'tsconfig.eslint.json',
		tsconfigRootDir: __dirname,
		sourceType: 'module'
	},
	overrides: [
		{
			files: ['*.ts'],
			rules: {
				'deprecation/deprecation': 'warn',
				'@typescript-eslint/no-explicit-any': 'warn',
				'@typescript-eslint/return-await': 'off',
				'no-restricted-imports': [
					'error',
					{
						patterns: [
							{
								group: ['package.json'],
								message: 'Do not import directly from package.json! Add required attributes to npm config.'
							}
						]
					}
				],
				'import/order': 'off',
				'no-restricted-syntax': ['off', 'ForOfStatement'],
				'no-await-in-loop': 'off'
			}
		},
		{
			files: ['packages/shared/src/db/models/**'],
			rules: {
				'import/no-cycle': 'off',
				'no-param-reassign': 'off'
			}
		},
		{
			files: ['tests/**/*.ts'],
			rules: {
				'import/no-relative-packages': 'off'
			}
		},
		{
			files: ['**/tests/cases/**'],
			rules: {
				'@typescript-eslint/no-var-requires': 'off',
				'@typescript-eslint/no-unused-expressions': 'off',
				'global-require': 'off',
				'import/no-dynamic-require': 'off'
			}
		}
	]
}
