import util from 'node:util'
import { randomUUID } from 'node:crypto'
import { Request, Response, NextFunction } from 'express'
import Redactyl from 'redactyl.js'

// utils
import logger from '../utils/logger'
import { maskToken } from '../../../../packages/shared/src/utils/helpers/general'

const sensitiveData = ['password', 'currentPassword', 'oldPassword', 'newPassword']
const tokens = ['authorization', 'accessToken', 'refreshToken']
const maskedText = '********'

const redactyl = new Redactyl({
	properties: [...sensitiveData],
	text: maskedText,
	replacer: (key, value) => {
		let newValue = value

		// mask tokens
		// NOTE: does not work for masking nested structures for example "test_array": { "authorization": [{ "key": "sensitive_value" }]}
		if (typeof value === 'string' && tokens.includes(key)) {
			newValue = maskToken(value) as any
		}

		return newValue
	}
})

export default function loggingMiddleware(req: Request, _res: Response, next: NextFunction) {
	try {
		const requestID = randomUUID()

		logger.info({
			request: {
				requestID,
				method: req.method,
				url: req.originalUrl,
				header: redactyl.redact<any>(req.headers),
				query: util.inspect(redactyl.redact<any>(req.query), { breakLength: Infinity, compact: true, depth: 10 }),
				body: util.inspect(redactyl.redact<any>(req.body), { breakLength: Infinity, compact: true, depth: 10 })
			}
		})

		req.requestID = requestID

		return next()
	} catch (err) {
		return next(err)
	}
}
