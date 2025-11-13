import 'colors'
import path from 'node:path'
import { Dialect } from 'sequelize'

// utils
import { HOST } from '../packages/shared/src/utils/enums'
import { CRON_BULLMQ_ENTITY } from '../apps/scheduler/src/utils/enums'

// types
import { IConfig } from '../types/config'

// #region config parsers
const parseConfigNumber = (value: string | undefined, defaultValue: number) => {
	let resultValue

	if (value) {
		resultValue = +value
	}

	if (!resultValue && resultValue !== 0) {
		resultValue = defaultValue
	}

	return resultValue
}

// #region postgres connection object parsers
const getPostgresConnectionObject = (url: URL) => {
	return {
		host: url.hostname,
		port: +url.port,
		database: url.pathname.replace('/', ''),
		password: url.password,
		username: url.username
	}
}

type buildDatabaseSimpleConnectionConfigReturnType<T extends string | undefined> = T extends string
	? ReturnType<typeof getPostgresConnectionObject> & {
			dialect: Dialect
		}
	: T extends undefined
		? null
		: never
export const buildDatabaseSimpleConnectionConfig = <T extends string | undefined>(dbConnectionUrl: T) => {
	if (!dbConnectionUrl) {
		return null as buildDatabaseSimpleConnectionConfigReturnType<T>
	}

	const databaseURL = new URL(dbConnectionUrl)

	const dbConnection = getPostgresConnectionObject(databaseURL)

	return {
		dialect: databaseURL.protocol.replace(':', '') as Dialect,
		...dbConnection
	} as buildDatabaseSimpleConnectionConfigReturnType<T>
}
// #endregion
// #endregion

// define filesystem paths
const logDirectoryPath = path.resolve(process.cwd(), 'logs')

const appDatabaseSimpleConnectionConfig = buildDatabaseSimpleConnectionConfig(process.env.POSTGRESQL_URL ?? 'postgres://postgres:root@127.0.0.1:5432/datab')
const initDatabaseSimpleConnectionConfig = buildDatabaseSimpleConnectionConfig(process.env.POSTGRESQL_URL ?? 'postgres://postgres:root@localhost:5432/datab')

export default {
	server: {
		env: process.env.NODE_ENV,
		host: process.env.HOST ?? HOST.localServer,
		hostname: process.env.HOSTNAME,
		domain: process.env.DOMAIN ?? 'http://localhost:3000'
	},
	backend: {
		port: parseConfigNumber(process.env.PORT, 3001)
	},
	bullMQ: {
		dashboard: {
			port: 7000,
			sessionSecret: process.env.BULLMQ_DASHBOARD_SESSION_SECRET,
			username: process.env.BULLMQ_DASHBOARD_USERNAME,
			password: process.env.BULLMQ_DASHBOARD_PASSWORD
		},
		scheduledJobs: {
			[CRON_BULLMQ_ENTITY.FILE_CLEANUP]: '0 1 * * *' // At 01:00 UTC.
		},
		queues: {
			default: {
				removeOnCompleteAge: 7 * 24 * 60 * 60, // 7 days in seconds
				removeOnFailAge: 30 * 24 * 60 * 60, // 30 days in seconds,
				removeOnCompleteMaxCount: 1000, // max 1 000 records
				removeOnFailMaxCount: 1000 // max 1 000 records
			}
		}
	},
	database: {
		app: {
			options: {
				dialectOptions: {
					clientMinMessages: 'ignore'
				},
				keepDefaultTimezone: true,
				minifyAliases: true,
				logging: false,
				pool: {
					min: 1,
					max: 5
				},
				...appDatabaseSimpleConnectionConfig
			}
		},
		init: {
			options: {
				dialectOptions: {
					clientMinMessages: false
				},
				keepDefaultTimezone: true,
				minifyAliases: true,
				logging: false,
				pool: {
					min: 1,
					max: 1,
					maxUses: 1,
					acquire: 999999,
					idle: 999999
				},
				...initDatabaseSimpleConnectionConfig
			}
		}
	},
	logs: {
		logDirectoryPath
	},
	redis: {
		bullMQ: {
			url: process.env.BULLMQ_REDIS_URL ?? 'redis://:PLEASE_CHANGE_ME@127.0.0.1:16379',
			options: {
				retryStrategy: (times: number) => Math.min(times * 100, 30000), // reconnect after max 30s
				maxRetriesPerRequest: null,
				enableReadyCheck: false
			}
		}
	},
	cms: {
		baseUrl: process.env.CMS_BASE_URL
	},
	npm: {
		packageName: process.env.npm_package_name,
		packageVersion: process.env.npm_package_version
	}
} satisfies IConfig
