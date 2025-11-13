import config from 'config'
import { Job, Queue } from 'bullmq'
import { Logger } from 'winston'

// utils
import { BULLMQ_ENTITY, ENV } from '../../../../packages/shared/src/utils/enums'
import { buildError } from '../../../../packages/shared/src/utils/logger'

const serverConfig = config.get('server')

export type ProcessorContext = {
	entity: BULLMQ_ENTITY
	logger: Logger
	queue: Queue
}

export const processJob = async <IJobDataType>(processor: (job: Job, ctx: ProcessorContext) => Promise<IJobDataType>, job: Job, ctx: ProcessorContext): Promise<IJobDataType> => {
	const { logger } = ctx

	try {
		const result = await processor(job, ctx)

		return result
	} catch (err) {
		if (serverConfig.env === ENV.development) {
			// eslint-disable-next-line no-console
			console.log(err)
		}

		logger.error(buildError(err))

		// all errors are rejected (event non-system errors) since we want them to be shown in bullMQ as failed jobs
		return Promise.reject(err)
	}
}
