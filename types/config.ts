import { Dialect, Options } from 'sequelize'

// utils
import { ENV, HOST } from '../packages/shared/src/utils/enums'
import { CRON_BULLMQ_ENTITY } from '../apps/scheduler/src/utils/enums'

import { IRedisConfig } from '../packages/shared/src/services/redis/redis'
import { ICmsConfig } from '../packages/shared/src/services/external/cms/cms'

interface IServerConfig {
	env: ENV
	host: HOST
	hostname: string
	domain: string
}

interface IBackendConfig {
	port: number
}

interface IBullMQConfig {
	dashboard: {
		port: number
		sessionSecret: string
		username: string
		password: string
	}
	scheduledJobs: {
		[key in CRON_BULLMQ_ENTITY]: string
	}
	queues: {
		default: {
			removeOnCompleteAge: number
			removeOnFailAge: number
			removeOnCompleteMaxCount: number
			removeOnFailMaxCount: number
		}
	}
}

// #region database config
interface IRequiredOptions {
	dialect: Dialect
}

interface IRequiredConnectionOptions {
	host: string
	port: number
	database: string
	password: string
	username: string
}

interface IDatabaseConfig {
	app: {
		options: Options & IRequiredConnectionOptions & IRequiredOptions
	}
	init: {
		options: Options & IRequiredConnectionOptions & IRequiredOptions
	}
}
// #endregion

interface ILogsConfig {
	logDirectoryPath: string
}

interface INpmConfig {
	packageName: string
	packageVersion: string
}

export interface IConfig {
	server: IServerConfig
	backend: IBackendConfig
	bullMQ: IBullMQConfig
	database: IDatabaseConfig
	redis: IRedisConfig
	logs: ILogsConfig
	cms: ICmsConfig
	npm: INpmConfig
}
