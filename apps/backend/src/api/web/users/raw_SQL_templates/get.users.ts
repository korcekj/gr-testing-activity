import { assign, join, map, split } from 'lodash'
import { QueryTypes } from 'sequelize'
import dayjs from 'dayjs'

// connections
import { appSequelize } from '../../../../../../../packages/shared/src/services/db/db.app'

// utils
import { createSlug } from '../../../../../../../packages/shared/src/utils/helpers/general'
import { hasValidRawCondition, uglifyRawSqlQuery } from '../../../../../../../packages/shared/src/utils/helpers/database'

// types
import { IRawOrder } from '../../../../types/interfaces'
import { IPagination } from '../../../../../../../packages/shared/src/types/interfaces'

export interface IConditions {
	search?: string
	userIDs?: string[]
}

interface IRawUser {
	id: string
	email: string
	firstName: string | undefined
	lastName: string | undefined
	phone: string | undefined
	phonePrefixCountryCode: string | undefined
	createdAt: string
	updatedAt: string
	deletedAt: string | undefined
}

const normalizeReplacementsAndConditions = (conditions: IConditions, pagination: { limit?: number; offset?: number } = {}) => {
	const searchSlug = createSlug(conditions.search) || null
	const splittedSearch = conditions.search ? split(searchSlug, '-') : null
	const searchReplacements = map(splittedSearch, (slug, index) => ({ [`search${index}`]: `%${slug}%` }))

	return {
		replacements: assign(
			{
				userIDs: conditions?.userIDs,
				...pagination
			},
			...searchReplacements
		),
		conditions: {
			search: searchSlug ?? undefined,
			userIDs: (conditions.userIDs?.length ?? 0) > 0 ? conditions.userIDs : undefined
		}
	}
}

/**
 * Get users
 * @param {IConditions} conditions
 * @param {IRawOrder} order
 * @param {IPagination} pagination
 * @returns {Promise<IRawUser[]>} Array of user objects
 */
export const getUsersData = async (conditions: IConditions, order: IRawOrder, pagination: IPagination) => {
	const { replacements: normalizedReplacements, conditions: normalizedConditions } = normalizeReplacementsAndConditions(conditions, pagination)

	const formattedRawQuery = /* SQL */ `
		SELECT
			"user"."id",
			"user"."email",
			"user"."firstName",
			"user"."lastName",
			"user"."phone",
			"user"."phonePrefixCountryCode",
			"user"."createdAt",
			"user"."updatedAt",
			"user"."deletedAt"
		FROM "users" AS "user"
		WHERE (
			"user"."deletedAt" IS NULL
			${
				hasValidRawCondition<IConditions>({
					search: normalizedConditions.search,
					userIDs: normalizedConditions.userIDs
				})
					? /* SQL */ `AND
						${[
							normalizedConditions.search &&
								/* SQL */ `(
								(${join(
									map(
										split(createSlug(conditions.search), '-'),
										(_slug, index) =>
											/* SQL */ `CONCAT_WS('-', "user"."firstNameSlug", "user"."lastNameSlug", "user"."emailSlug", "user"."phone") ILIKE :search${index}`
									),
									' AND '
								)})
							)`,
							normalizedConditions.userIDs && /* SQL */ `"user"."id" IN ( :userIDs )`
						]
							.filter((v) => !!v)
							.join('\nAND ')}
					`
					: ''
			}
		)
		ORDER BY ${order.order}
		LIMIT :limit OFFSET :offset
	`

	const resultRawQuery = uglifyRawSqlQuery(formattedRawQuery)
	const rawQueryResult = await appSequelize.query<{
		id: string
		email: string | null
		firstName: string | null
		lastName: string | null
		phone: string | null
		phonePrefixCountryCode: string | null
		createdAt: string
		updatedAt: string
		deletedAt: string | null
	}>(resultRawQuery, {
		nest: true,
		type: QueryTypes.SELECT,
		replacements: normalizedReplacements
	})

	const users: IRawUser[] = map(rawQueryResult, (user) => {
		return {
			id: user.id,
			email: user.email!,
			firstName: user.firstName ?? undefined,
			lastName: user.lastName ?? undefined,
			phone: user.phone ?? undefined,
			phonePrefixCountryCode: user.phonePrefixCountryCode ?? undefined,
			createdAt: dayjs(user.createdAt).toISOString(),
			updatedAt: dayjs(user.updatedAt).toISOString(),
			deletedAt: user.deletedAt ? dayjs(user.deletedAt).toISOString() : undefined
		}
	})

	return users
}

/**
 * Get users count
 * @param {IConditions} conditions
 * @returns {Promise<number>} Users count
 */
export const getUsersCount = async (conditions: IConditions) => {
	const { replacements: normalizedReplacements, conditions: normalizedConditions } = normalizeReplacementsAndConditions(conditions)

	const formattedRawQuery = /* SQL */ `
		SELECT
			count( * ) AS "count"
		FROM "users" AS "user"
		WHERE (
			"user"."deletedAt" IS NULL
			${
				hasValidRawCondition<IConditions>({
					search: normalizedConditions.search,
					userIDs: normalizedConditions.userIDs
				})
					? /* SQL */ `AND
						${[
							normalizedConditions.search &&
								/* SQL */ `(
								(${join(
									map(
										split(createSlug(conditions.search), '-'),
										(_slug, index) =>
											/* SQL */ `CONCAT_WS('-', "user"."firstNameSlug", "user"."lastNameSlug", "user"."emailSlug", "user"."phone") ILIKE :search${index}`
									),
									' AND '
								)})
							)`,
							normalizedConditions.userIDs && /* SQL */ `"user"."id" IN ( :userIDs )`
						]
							.filter((v) => !!v)
							.join('\nAND ')}
					`
					: ''
			}
		)`

	const resultRawQuery = uglifyRawSqlQuery(formattedRawQuery)
	const rawQueryResult = await appSequelize.query<{ count: number }>(resultRawQuery, {
		type: QueryTypes.SELECT,
		replacements: normalizedReplacements
	})

	return rawQueryResult[0].count ?? 0
}
