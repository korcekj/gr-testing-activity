import Joi from 'joi'

// utils
import { MESSAGE_TYPE } from './enums'

export interface ResponseErrorItem {
	type: string
	message: string
	path?: string
}

const prepareErrorItems = (message: string | Joi.ValidationErrorItem[]) => {
	if (typeof message === 'string') {
		return [
			{
				type: MESSAGE_TYPE.ERROR,
				message
			}
		]
	}

	return message.map((item) => ({
		type: MESSAGE_TYPE.ERROR,
		message: item.message,
		path: item.path.join('.')
	}))
}

export default class ResponseError extends Error {
	status: number
	items: ResponseErrorItem[]
	responseType: 'json' | 'plain'

	constructor(status: number, message: string | Joi.ValidationErrorItem[], responseType: 'json' | 'plain' = 'json') {
		super(JSON.stringify(message))

		this.responseType = responseType
		this.status = status
		this.items = prepareErrorItems(message)
	}

	static fromError(status: number, err: Error) {
		const { name, message, stack, ...rest } = err

		const newErr = new this(status, message)
		newErr.name = name
		newErr.stack = stack
		Object.assign(newErr, rest)

		return newErr
	}
}
