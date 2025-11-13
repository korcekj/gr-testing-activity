import winston from 'winston'
import WinstonDailyRotateFile from 'winston-daily-rotate-file'

import { defineFileName } from '../../../../packages/shared/src/utils/logger'

export default winston.createLogger({
	format: winston.format.combine(
		winston.format.timestamp({
			format: 'YYYY-MM-DD HH:mm:ss:SSS'
		}),
		winston.format.printf((info) => {
			const { level, timestamp, message } = info
			return JSON.stringify({ level, timestamp, message })
		})
	),
	transports: [
		new WinstonDailyRotateFile({
			filename: defineFileName('server/error/%DATE%.log'),
			datePattern: 'YYYY-MM-DD',
			zippedArchive: false,
			level: 'error',
			maxSize: '500m',
			maxFiles: '120d'
		}),
		new WinstonDailyRotateFile({
			filename: defineFileName('server/info/%DATE%.log'),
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
