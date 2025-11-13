import path from 'node:path'

import { buildDatabaseSimpleConnectionConfig } from './default'

// types
import { IConfig } from '../types/config'

// define filesystem paths
const logDirectoryPath = path.resolve(process.cwd(), 'logs', 'tests')

const appDatabaseSimpleConnectionConfig = buildDatabaseSimpleConnectionConfig(process.env.POSTGRESQL_URL ?? 'postgres://postgres:root@127.0.0.1:5432/datab_test')

export const testDatabaseWorkerName = process.env.MOCHA_WORKER_ID
	? `${appDatabaseSimpleConnectionConfig.database}_${process.env.MOCHA_WORKER_ID}`
	: appDatabaseSimpleConnectionConfig.database
export const databaseBaseName = appDatabaseSimpleConnectionConfig.database

export default {
	database: {
		app: {
			options: {
				...appDatabaseSimpleConnectionConfig,
				database: testDatabaseWorkerName
			}
		},
		init: {
			options: {
				...appDatabaseSimpleConnectionConfig,
				database: testDatabaseWorkerName
			}
		}
	},
	logs: {
		logDirectoryPath
	},
	redis: {
		bullMQ: {
			options: {
				enableOfflineQueue: true
			}
		}
	}
} satisfies DeepPartial<IConfig>
