import path from 'node:path'
import util from 'node:util'
import fs from 'node:fs'
import { Request } from 'express'
import winston from 'winston'
import WinstonDailyRotateFile from 'winston-daily-rotate-file'
import config from 'config'

const logsConfig = config.get('logs')

// NOTE: ensure logs directory exists
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
fs.existsSync(logsConfig.logDirectoryPath) || fs.mkdirSync(logsConfig.logDirectoryPath, { recursive: true })

// eslint-disable-next-line no-console
console.log('Filesystem is used for logging'.yellow)

export const defineFileName = (postfix: string) => path.join(logsConfig.logDirectoryPath, postfix)

export const axiosLogger = winston.createLogger({
	format: winston.format.combine(
		winston.format.timestamp({
			format: 'YYYY-MM-DD HH:mm:ss'
		}),
		winston.format.printf((info) => {
			const { level, timestamp, message } = info
			return JSON.stringify({ level, timestamp, message })
		})
	),
	transports: [
		new WinstonDailyRotateFile({
			filename: defineFileName('externalServices/info/%DATE%.log'),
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

interface IAdditionalErrorData {
	errStatus?: number
	req?: Request
	errorID?: string
	[key: string]: unknown
}

/**
 * Builds error string which will be logged
 */
export const buildError = (err: Error, additionalData?: IAdditionalErrorData) => {
	const { errStatus, req, errorID, ...rest } = additionalData ?? {}

	const log = {
		error: {
			errorID,
			status: errStatus,
			name: err.name,
			message: err.message,
			stack: err.stack && util.inspect(err.stack)
		},
		additionalData: rest
	}

	let resultLog
	if (req) {
		resultLog = {
			...log,
			request: {
				requestID: req.requestID,
				method: req.method,
				url: req.originalUrl
			}
		}
	} else {
		resultLog = log
	}

	return resultLog
}
