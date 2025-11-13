import { JobsOptions, Queue } from 'bullmq'
import config from 'config'

import { startBullBoardServer } from './bullBoard'

// connections
import { appSequelize } from '../../../packages/shared/src/services/db/db.app'
import { bullMQRedis } from '../../../packages/shared/src/services/redis/redis.bullmq'

// utils
import { bullMQLogger } from './utils/logger'
import { buildError } from '../../../packages/shared/src/utils/logger'
import { CRON_BULLMQ_ENTITIES, CRON_BULLMQ_ENTITY } from './utils/enums'
import { BULLMQ_ENTITIES, ENV } from '../../../packages/shared/src/utils/enums'
// NOTE: import axios for init interceptor for global axios
import '../../../packages/shared/src/utils/axios'

// workers
import * as fileCleanupEntity from './entities/fileCleanup'

const serverConfig = config.get('server')
const bullMQConfig = config.get('bullMQ')

const logger = bullMQLogger('scheduler')

// #region cron jobs initialization
const buildCronQueueBaseData = <T extends CRON_BULLMQ_ENTITY>(entity: T, queue: Queue) => {
	return {
		queue,
		repeatableJobs: [
			{
				name: entity,
				data: {},
				opts: {
					repeat: {
						pattern: bullMQConfig.scheduledJobs[entity]
					}
				}
			}
		]
	}
}

const initCronJobs = async () => {
	const cronJobsData: { queue: Queue; repeatableJobs: { name: CRON_BULLMQ_ENTITY; data: Record<string, never>; opts?: JobsOptions }[] }[] = [
		buildCronQueueBaseData(fileCleanupEntity.entity, fileCleanupEntity.queue)
	]

	CRON_BULLMQ_ENTITIES.forEach((entity) => {
		const cronJobData = cronJobsData.find((c) => c.queue.name === entity)

		if (!cronJobData) {
			throw new Error(`You probably forgot to add "${entity}" cron job!`)
		}
	})

	await Promise.all(
		cronJobsData.map(async (cronJobData) => {
			// remove old repeatable jobs from redis
			const jobs = await cronJobData.queue.getJobSchedulers()
			await Promise.all(
				jobs.map((job) => {
					return cronJobData.queue.removeJobScheduler(job.key)
				})
			)

			// recreate new repeatable jobs with current options
			await Promise.all(
				cronJobData.repeatableJobs.map((repeatableJob) => {
					return cronJobData.queue.add(repeatableJob.name, repeatableJob.data, repeatableJob.opts)
				})
			)
		})
	)
}
// #endregion

// #region workers initialization
const runBullMQWorkers = async () => {
	// start workers
	const workers = [fileCleanupEntity.startWorker()]

	BULLMQ_ENTITIES.forEach((entity) => {
		const worker = workers.find((w) => w.name === entity)

		if (!worker) {
			throw new Error(`You probably forgot to add "${entity}" worker!`)
		}
	})

	return workers
}
// #endregion

export default (async () => {
	try {
		// re-initialize cron jobs
		await initCronJobs()

		// start workers
		const workers = await runBullMQWorkers()

		// NOTE: when error occurs when starting bullBoard, error is logged in startBullBoardServer using its own logger and whole process is terminated
		const bullBoardServer = await startBullBoardServer()

		// #region graceful shutdown
		const gracefulShutdown = async (signal: string) => {
			try {
				// eslint-disable-next-line no-console
				console.log(`[${new Date().toISOString()}] Received ${signal}, Closing server...`.green)

				// close bullBoard http server
				await new Promise<void>((resolve, reject) => {
					bullBoardServer?.close((err) => {
						if (err) {
							return reject(err)
						}
						return resolve()
					})
				})
				// eslint-disable-next-line no-console
				console.log(`\tBullBoard server closed successfully`.green)

				// close all bullMQ workers
				await Promise.all(workers.map((worker) => worker.close()))
				// eslint-disable-next-line no-console
				console.log(`\tBullmq workers closed successfully`.green)

				// close redis connections
				await Promise.all([bullMQRedis.quit()])
				// eslint-disable-next-line no-console
				console.log(`\tRedis connections closed successfully`.green)

				// close database connections
				await Promise.all([appSequelize.close()])
				// eslint-disable-next-line no-console
				console.log(`\tDatabase connections closed successfully`.green)

				process.exit(0)
			} catch (err) {
				// eslint-disable-next-line no-console
				console.log(`Error during closing server`.red, err)
				process.exit(1)
			}
		}

		process.on('SIGINT', gracefulShutdown)
		process.on('SIGTERM', gracefulShutdown)
		// #endregion

		// eslint-disable-next-line no-console
		console.log(`[${new Date().toISOString()}] BullMQ started in ${serverConfig.env} mode`.green)
	} catch (err) {
		// eslint-disable-next-line no-console
		console.log(`Error occurred while starting BullMQ: ${err}`)

		logger.error(buildError(err))

		process.exit(1)
	}
})()

// #region error handling
/**
 * uncaught exception:
 *	- without listener/handler
 *		- process will be terminated
 *		- error will be outputted to console automatically
 *	- with listener/handler
 *		- process will continue to run
 *		- error will NOT be outputted to console automatically
 */
process.on('uncaughtException', (err) => {
	const { message } = err

	const newError = err
	newError.message = `[uncaught exception] - ${message}`

	// log error to file/cloudwatch
	logger.error(buildError(newError))

	// if sentry is enabled, error will be outputted to console automatically

	// log error ro console
	if (serverConfig.env === ENV.development) {
		// eslint-disable-next-line no-console
		console.log(newError)
	}
})

/**
 * unhandled rejection:
 *	- without listener/handler
 *		- process will be terminated
 *		- error will be outputted to console automatically
 *	- with listener/handler
 *		- process will continue to run
 *		- error will NOT be outputted to console automatically
 */
process.on('unhandledRejection', (err: Error) => {
	const { message } = err

	const newError = err
	newError.message = `[unhandled rejection] - ${message}`

	// log error to file/cloudwatch
	logger.error(buildError(newError))

	// if sentry is enabled, error will be outputted to console automatically

	// log error ro console
	if (serverConfig.env === ENV.development) {
		// eslint-disable-next-line no-console
		console.log(newError)
	}
})
// #endregion
