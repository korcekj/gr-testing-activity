import util from 'node:util'
import winston from 'winston'
import WinstonDailyRotateFile from 'winston-daily-rotate-file'

import { defineFileName } from '../../../../packages/shared/src/utils/logger'
import { BULLMQ_ENTITY } from '../../../../packages/shared/src/utils/enums'

export const bullMQLogger = (name: string) =>
	winston.createLogger({
		format: winston.format.combine(
			winston.format.timestamp({
				format: 'YYYY-MM-DD HH:mm:ss'
			}),
			winston.format.printf((info) => {
				const { level, timestamp, message } = info
				return JSON.stringify({ level, timestamp, message, entity: name })
			})
		),
		transports: [
			new WinstonDailyRotateFile({
				filename: defineFileName(`bullMQ/${name}/error/%DATE%.log`),
				datePattern: 'YYYY-MM-DD',
				zippedArchive: false,
				level: 'error',
				maxSize: '500m',
				maxFiles: '120d'
			}),
			new WinstonDailyRotateFile({
				filename: defineFileName(`bullMQ/${name}/info/%DATE%.log`),
				datePattern: 'YYYY-MM-DD',
				zippedArchive: false,
				level: 'info',
				maxSize: '500m',
				maxFiles: '120d'
			})
		],
		// do not exit on handled exceptions
		exitOnError: false
	})

/**
 * Builds bullmq error which will be logged
 * @param {Error} err
 * @param {{ entity: BULLMQ_ENTITY; jobID: string }} job
 * @param {{ [att: string]: string }} additionalData
 * @returns {object}
 */
export const buildBullmqError = (err: Error, job: { entity: BULLMQ_ENTITY; jobID: string }, additionalData?: { [att: string]: string | string[] | number[] }) => {
	const log = {
		error: {
			name: err.name,
			message: err.message,
			stack: err.stack && util.inspect(err.stack)
		},
		job: {
			entity: job.entity,
			jobID: job.jobID
		},
		additionalData
	}

	return log
}

export class BullmqJobError extends Error {
	details: unknown

	constructor(message: string, details: unknown) {
		super(message)
		this.name = 'BullmqJobError'
		this.details = details
	}
}
