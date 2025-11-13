import path from 'node:path'
import dotenv from 'dotenv'

const rootDir = path.resolve(__dirname, '..')

dotenv.config({ path: [path.join(rootDir, '.env.vault'), path.join(rootDir, '.env')], override: true })

// trim values of all env variables
// eslint-disable-next-line no-restricted-syntax
for (const [key, value] of Object.entries(process.env)) {
	process.env[key] = (value as string).trim()
}
