import { Request, Response, NextFunction } from 'express'
import Joi from 'joi'
import { split } from 'lodash'

import { getUsersCount, getUsersData, IConditions } from './raw_SQL_templates/get.users'

// utils
import ResponseError from '../../../utils/ResponseError'
import createOrder, { buildCreateOrderError } from '../../../utils/createOrder'
import { MAX_ARRAY_ITEMS } from '../../../utils/enums'
import { countryCodeRequestResponseSchema, orderRequestSchema, paginationResponseSchema, phoneRequestResponseSchema } from '../../../utils/joiSchemas'
import { signedIntegerSchema } from '../../../../../../packages/shared/src/utils/joiSchemas'

// types
import { IRawOrder } from '../../../types/interfaces'

const allowedOrderColumns = {
	fullName: '-',
	email: 'email'
}

export const requestSchema = Joi.object({
	body: Joi.object(),
	query: Joi.object({
		search: Joi.string().max(255).optional().allow(null, ''),
		userIDs: Joi.array().items(Joi.string().uuid().required()).max(MAX_ARRAY_ITEMS).single().optional(),
		order: orderRequestSchema(allowedOrderColumns, 'fullName:asc'),
		limit: signedIntegerSchema.min(1).max(1000).optional().default(25),
		page: signedIntegerSchema.min(1).optional().default(1)
	}),
	params: Joi.object()
})

export const responseSchema = Joi.object({
	users: Joi.array()
		.items(
			Joi.object({
				id: Joi.string().uuid().required(),
				email: Joi.string().max(255).required(),
				firstName: Joi.string().max(100).optional(),
				lastName: Joi.string().max(100).optional(),
				phone: phoneRequestResponseSchema.optional(),
				phonePrefixCountryCode: countryCodeRequestResponseSchema.optional(),
				createdAt: Joi.string().isoDate().required(),
				updatedAt: Joi.string().isoDate().required(),
				deletedAt: Joi.string().isoDate().optional()
			})
		)
		.required(),
	pagination: paginationResponseSchema
})

type RequestType = Joi.extractType<typeof requestSchema>
type ResponseType = Joi.extractType<typeof responseSchema>

export const workflow = async (req: Request & RequestType, res: Response<ResponseType>, next: NextFunction) => {
	try {
		const { query } = req

		const conditions: IConditions = {
			search: query.search ?? undefined,
			userIDs: query.userIDs
		}

		const { limit } = query
		const offset = query.page * limit - limit

		const resultOrder: IRawOrder = {
			order: '',
			attributes: []
		}

		const createOrderResult = createOrder(query.order, allowedOrderColumns, 'raw')
		if (createOrderResult.error) {
			const error = buildCreateOrderError(createOrderResult.error)
			throw new ResponseError(error.code, error.message)
		} else {
			const splittedOrder = createOrderResult.order.split(', ')
			const splittedSecondOrderIndex = split(splittedOrder[1], ' ')

			if (createOrderResult.key === 'fullName') {
				resultOrder.order = /* SQL */ `
					"user"."lastName" ${createOrderResult.direction},
					"user"."firstName" ASC,
					${splittedSecondOrderIndex.length === 2 ? `${splittedSecondOrderIndex[0]} ${splittedSecondOrderIndex[1]}` : ''}
				`
			} else {
				resultOrder.order = createOrderResult.order
			}
		}

		const [users, usersCount] = await Promise.all([getUsersData(conditions, resultOrder, { offset, limit }), getUsersCount(conditions)])

		return res.json({
			users,
			pagination: {
				limit,
				page: query.page,
				totalPages: Math.ceil(usersCount / limit) || 0,
				totalCount: usersCount
			}
		})
	} catch (error) {
		return next(error)
	}
}
