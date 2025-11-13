import { Queue, Worker } from 'bullmq'
import winston from 'winston'

// utils
import { buildError } from '../../../../packages/shared/src/utils/logger'

const setupWorkerEventListeners = (worker: Worker, logger: winston.Logger) => {
	// NOTE: uncomment event listeners if needed
	// prev -> previous state (event)

	// when worker takes job from queue and starts to process it
	// worker.on('active', (job, prev) => {
	// 	logger.info(`WORKER ${worker.name} -> active: job=${job.name}, prev=${prev}`)
	// })

	// when worker is closed
	// worker.on('closed', () => {
	// 	logger.info(`WORKER ${worker.name} -> closed`)
	// })

	// when worker is closing
	// worker.on('closing', (msg) => {
	// 	logger.info(`WORKER ${worker.name} -> closing: msg=${msg}`)
	// })

	// when worker has completed job
	// worker.on('completed', (job, result, prev) => {
	// 	logger.info(`WORKER ${worker.name} -> completed: job=${job.name}, result=${result}, prev=${prev}`)
	// })

	// when queue is drained and there are no more jobs left
	// worker.on('drained', () => {
	// 	logger.info(`WORKER ${worker.name} -> drained`)
	// })

	// when there is error in worker
	worker.on('error', (failedReason) => {
		logger.error(buildError({ ...failedReason, message: `WORKER ${worker.name} error: ${failedReason.message}` }))
	})

	// when job has failed
	// worker.on('failed', (job, error, prev) => {
	// 	logger.info(`WORKER ${worker.name} -> failed: job=${job.name}, error=${error}, prev=${prev}`)
	// })

	// when worker is paused
	// worker.on('paused', () => {
	// 	logger.info(`WORKER ${worker.name} -> paused`)
	// })

	// when progress of job is updated
	// worker.on('progress', (job, progress) => {
	// 	logger.info(`WORKER ${worker.name} -> progress: job=${job.name}, progress=${progress}`)
	// })

	// when worker is resumed
	// worker.on('resumed', () => {
	// 	logger.info(`WORKER ${worker.name} -> resumed`)
	// })

	// when worker could not process job and returns it to queue
	// worker.on('stalled', (jobId, prev) => {
	// 	logger.info(`WORKER ${worker.name} -> stalled: job=${jobId}, prev=${prev}`)
	// })
}

const setupQueueEventListeners = (queue: Queue, logger: winston.Logger) => {
	// NOTE: uncomment event listeners if needed

	// when queue is cleaned (clean method was called)
	// queue.on('cleaned', (jobs, type) => {
	// 	logger.info(`QUEUE ${queue.name} -> cleaned: jobs=${jobs}, type=${type}`)
	// })

	// when there is error in queue
	queue.on('error', (err) => {
		logger.error(buildError({ ...err, message: `QUEUE ${queue.name} error: ${err.message}` }))
	})

	// when queue is paused
	// queue.on('paused', () => {
	// 	logger.info(`QUEUE ${queue.name} -> paused`)
	// })

	// when progress of job is updated
	// queue.on('progress', (job, progress) => {
	// 	logger.info(`QUEUE ${queue.name} -> progress: job=${job.name}, progress=${progress}`)
	// })

	// when job is removed
	// queue.on('removed', (job) => {
	// 	logger.info(`QUEUE ${queue.name} -> removed: job=${job.name}`)
	// })

	// when queue is resumed
	// queue.on('resumed', () => {
	// 	logger.info(`QUEUE ${queue.name} -> resumed`)
	// })

	// when queue creates new job
	// queue.on('waiting', (job) => {
	// 	logger.info(`QUEUE ${queue.name} -> removed: job=${job.name}`)
	// })
}

// eslint-disable-next-line import/prefer-default-export
export const setupEventListeners = (entity: Worker | Queue, logger: winston.Logger) => {
	if (entity instanceof Worker) {
		setupWorkerEventListeners(entity, logger)
	} else if (entity instanceof Queue) {
		setupQueueEventListeners(entity, logger)
	} else {
		throw new Error('Unknown entity')
	}
}
