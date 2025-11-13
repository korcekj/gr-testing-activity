import { Association, Model, ModelStatic, Order, OrderItem } from 'sequelize'
import { Col, Fn, Literal } from 'sequelize/types/utils'

export enum CREATE_ORDER_ERROR {
	DIRECTION_NOT_ALLOWED = 'DIRECTION_NOT_ALLOWED',
	COLUMN_NOT_ALLOWED = 'COLUMN_NOT_ALLOWED',
	WRONG_FORMAT = 'WRONG_FORMAT',
	EMPTY_NOT_ALLOWED = 'EMPTY_NOT_ALLOWED'
}

type ResultType = 'raw' | 'object'

// same type as in sequelize, but it is not exported from there
type OrderItemAssociation = Association | ModelStatic<Model> | { model: ModelStatic<Model>; as: string } | string
type OrderItemColumn = string | Col | Fn | Literal
// use custom type since sequelize OrderItem contains directions (string) at the end (for unknown reason)
export type OrderItemWithoutDirection = OrderItemColumn | [...OrderItemAssociation[], OrderItemColumn]

function createOrder<T extends { [allowedColName: string]: string }>(
	order: string,
	allowedCols: T,
	resultType: 'raw',
	nulls?: 'NULLS FIRST' | 'NULLS LAST'
): { error: null; order: string; key: keyof T; direction: 'ASC' | 'DESC' } | { error: CREATE_ORDER_ERROR }

function createOrder<T extends { [allowedColName: string]: OrderItemWithoutDirection }>(
	order: string,
	allowedCols: T,
	resultType?: 'object',
	nulls?: 'NULLS FIRST' | 'NULLS LAST'
): { error: null; order: Order; key: keyof T; direction: 'ASC' | 'DESC' } | { error: CREATE_ORDER_ERROR }

function createOrder<T extends { [allowedColName: string]: string } | { [allowedColName: string]: OrderItemWithoutDirection }>(
	order: string,
	allowedCols: T,
	resultType: ResultType = 'object',
	nulls?: 'NULLS FIRST' | 'NULLS LAST'
) {
	if (order) {
		const orderItems = order.split(':')
		if (orderItems && orderItems.length === 2) {
			const [colName, rawDirection] = orderItems
			const queryOrder = allowedCols[colName]

			if (queryOrder) {
				const direction = rawDirection.toUpperCase()
				if (!['ASC', 'DESC'].includes(direction)) {
					return {
						error: CREATE_ORDER_ERROR.DIRECTION_NOT_ALLOWED
					}
				}

				if (resultType === 'raw') {
					if (typeof queryOrder === 'string') {
						const splittedQueryOrder = queryOrder.split('.').map((item) => `"${item}"`)

						let splittedQueryOrderWithoutLast: string[] = []
						if (splittedQueryOrder.length > 1) {
							splittedQueryOrderWithoutLast = splittedQueryOrder.slice(0, -1)
						}

						const resultQueryOrderItem = `${splittedQueryOrder.join('.')} ${direction}${nulls ? ` ${nulls}` : ''}`

						return {
							error: null,
							order: `${resultQueryOrderItem}, ${[...splittedQueryOrderWithoutLast, '"id"'].join('.')} ${direction}`,
							key: colName as keyof T,
							direction
						}
					}

					throw new Error(`raw order can contain only string values: ${queryOrder}`)
				}

				let resultQueryOrderItem: OrderItem
				if (Array.isArray(queryOrder)) {
					resultQueryOrderItem = [...queryOrder, `${direction}${nulls ? ` ${nulls}` : ''}`] as OrderItem
				} else {
					resultQueryOrderItem = [queryOrder, `${direction}${nulls ? ` ${nulls}` : ''}`]
				}

				return {
					error: null,
					order: <Order>[resultQueryOrderItem, ['id', direction]],
					key: colName as keyof T,
					direction
				}
			}

			return {
				error: CREATE_ORDER_ERROR.COLUMN_NOT_ALLOWED
			}
		}

		return {
			error: CREATE_ORDER_ERROR.WRONG_FORMAT
		}
	}

	return {
		error: CREATE_ORDER_ERROR.EMPTY_NOT_ALLOWED
	}
}

export const buildCreateOrderError = (error: CREATE_ORDER_ERROR) => {
	if (error === CREATE_ORDER_ERROR.DIRECTION_NOT_ALLOWED) {
		return { code: 400, message: 'error:Sort direction is not allowed' }
	}
	if (error === CREATE_ORDER_ERROR.COLUMN_NOT_ALLOWED) {
		return { code: 400, message: 'error:The sort column is not allowed' }
	}
	if (error === CREATE_ORDER_ERROR.WRONG_FORMAT) {
		return { code: 400, message: 'error:Incorrect collation format' }
	}
	if (error === CREATE_ORDER_ERROR.EMPTY_NOT_ALLOWED) {
		return { code: 400, message: 'error:An empty queue is not allowed' }
	}

	return { code: 500, message: `unknown createOrder error - ${error}` }
}

export default createOrder
