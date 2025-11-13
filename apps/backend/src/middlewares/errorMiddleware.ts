import http from 'node:http'
import { Request, NextFunction, Response } from 'express'
import config from 'config'
import { isAxiosError } from 'axios'

// utils
import ResponseError from '../utils/ResponseError'
import logger from '../utils/logger'
import { buildError } from '../../../../packages/shared/src/utils/logger'
import { MESSAGE_TYPE } from '../utils/enums'
import { ENV } from '../../../../packages/shared/src/utils/enums'

const serverConfig = config.get('server')

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function errorMiddleware(err: ResponseError | Error, req: Request, res: Response, _next: NextFunction) {
	if (serverConfig.env === ENV.development) {
		// eslint-disable-next-line no-console
		console.log(err)
	}

	// if status does not exist, assign 500
	let errStatus = 'status' in err ? err.status : 500

	// log error
	logger.error(buildError(err, { errStatus, req }))

	let messages
	let responseType: 'json' | 'plain' = 'json'
	if (errStatus < 500) {
		// only ResponseError has status < 500
		if (err instanceof ResponseError) {
			messages = err.items
			responseType = err.responseType
		}
	} else if (
		isAxiosError(err) &&
		/* eslint-disable prettier/prettier */
			(
				err.code === 'ECONNABORTED' || // timeout
				err.code === 'ERR_CANCELED' // AbortSignal
			)
			/* eslint-enable prettier/prettier */
	) {
		errStatus = 504
		responseType = 'plain'

		// eslint-disable-next-line no-param-reassign
		err.message = '' // clear message
	} else {
		messages = [
			{
				message: 'error:Something went wrong!',
				type: MESSAGE_TYPE.ERROR
			}
		]
	}

	if (responseType === 'plain') {
		return res.status(errStatus).end(err.message ?? http.STATUS_CODES[res.statusCode])
	}

	return res.status(errStatus).json({ messages })
	// return error response
}

process.on('unhandledRejection', (err: Error) => {
	const { message } = err

	const newError = err
	newError.message = `[unhandled rejection] - ${message}`

	if (serverConfig.env === ENV.development) {
		// eslint-disable-next-line no-console
		console.log(newError)
	}

	// log error to file/cloudwatch
	logger.error(buildError(newError, { errStatus: 500 }))
})
