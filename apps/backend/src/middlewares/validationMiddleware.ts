import 'colors'
import { Request, Response, NextFunction } from 'express'
import { Schema } from 'joi'

// utils
import ResponseError from '../utils/ResponseError'

const options = {
	abortEarly: false
}

export default function validationMiddleware(schema: Schema) {
	return (req: Request, _res: Response, next: NextFunction) => {
		if (!schema) {
			throw new Error('Validation schema is not provided')
		}

		const { query, body, params }: { query: Record<string, unknown>; body: typeof req.body; params: typeof req.params } = req

		Object.keys(query ?? {}).forEach((key) => {
			if (query[key] === 'null') {
				query[key] = null
			}
		})

		const result = schema.validate({ query, body, params }, options)

		if (result.error) {
			throw new ResponseError(400, result.error.details)
		}

		req.body = result.value.body
		req.query = result.value.query
		req.params = result.value.params

		return next()
	}
}
