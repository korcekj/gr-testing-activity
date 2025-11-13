import { Queue, Worker } from 'bullmq'

import jobProcessor, { IJobDataType, IJobReturnType } from './processor'

// connections
import { bullMQRedis } from '../../../../../packages/shared/src/services/redis/redis.bullmq'

// utils
import { setupEventListeners } from '../../utils/eventListeners'
import { buildQueueDefaultJobOptions } from '../../utils/queue'
import { processJob } from '../../utils/jobProcessor'
import { BULLMQ_ENTITY } from '../../../../../packages/shared/src/utils/enums'
import { bullMQLogger } from '../../utils/logger'

const entity = BULLMQ_ENTITY.FILE_CLEANUP
const logger = bullMQLogger(entity)

// #region queue
const defaultJobOptions = buildQueueDefaultJobOptions()

const queue = new Queue<IJobDataType, IJobReturnType, typeof entity>(entity, {
	connection: bullMQRedis,
	defaultJobOptions
})
setupEventListeners(queue, logger)
// #endregion

// #region worker
const startWorker = () => {
	const worker = new Worker<IJobDataType, IJobReturnType, typeof entity>(entity, (job) => processJob(jobProcessor, job, { entity, logger, queue }), {
		connection: bullMQRedis
	})
	setupEventListeners(worker, logger)

	return worker
}
// #endregion

export { entity, queue, startWorker }
