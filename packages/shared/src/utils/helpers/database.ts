import { Model } from 'sequelize'

// utils
import { createSlug } from './general'

interface ISequelizeCommonHookOptions {
	fields?: (string | number | symbol)[]
	updateOnDuplicate?: (string | number | symbol)[]
	skip?: string[]
	type?: string
}

const slugAutoUpdate = <T extends Model>(item: T, options: ISequelizeCommonHookOptions) => {
	const { fields, skip } = options
	if (fields) {
		fields.forEach((field) => {
			// Check if property exists among updated fields
			const property: any = field

			if (typeof property === 'string') {
				// Check if such slug attr. exist in the model and was Changed.
				// NOTE: In case of bulUpdate, changed() function will not be available. Also slug attr. will be updated even if it supposed to be skipped
				const slug: keyof T | string = `${property}Slug`
				if ((fields?.includes(slug) || skip?.includes(slug)) && (options.type === 'BULKUPDATE' || item.changed(property as keyof T))) {
					// eslint-disable-next-line no-param-reassign,@typescript-eslint/ban-ts-comment
					// @ts-ignore
					// eslint-disable-next-line no-param-reassign
					item[slug] = item[property] === null ? null : createSlug(String(item[property]))
					if (fields) {
						fields.push(slug)
					}

					// Update slug in case of slug property was provided in updateOnDuplicate option.
					// By default, sequelize DB query builder will not update it, if vale is not provided in updateOnDuplicate array
					if (options?.updateOnDuplicate && options.updateOnDuplicate.includes(property) && !options.updateOnDuplicate.includes(slug)) {
						options.updateOnDuplicate.push(slug)
					}
				}
			}
		})
	}
}

/**
 * Finds and updates slug attributes according to the request data and options. Is used as wrapper for slugAutoUpdate where all logic is processed
 * @param {Model | Model[]} items with generic type which extends model. In case of BULKUPDATE it will be a common object. This case is handled in slugAutoUpdate function
 * @param {ISequelizeCommonHookOptions} options options which are used in query. Some parameters should be added manually to type, as almost everywhere in sequelize it's type is extended with any like Type<any>
 */
export const slugAutoUpdateWrapper = (items: Model | Model[], options: ISequelizeCommonHookOptions) => {
	if (Array.isArray(items)) {
		items.forEach((item) => {
			slugAutoUpdate(item, options)
		})
	} else {
		slugAutoUpdate(items, options)
	}
}

/**
 * Returns uglified raw SQL query
 * @param {string} formattedRawSqlQuery Formatted raw SQL query (single/multi line comments, tabs, new lines)
 * @returns {string} Uglified raw SQL query (without single/multi line comments, tabs, new lines)
 */

export const uglifyRawSqlQuery = (formattedRawSqlQuery: string) => {
	return formattedRawSqlQuery
		.trim()
		.replace(/--.*\n/g, '')
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/\t/g, '')
		.replace(/\n/g, ' ')
		.replace(/ {2,}/g, ' ')
}

/**
 * Checks if provided conditions contain at least one not null/undefined value
 * @param {T} conditions Object containing conditions
 * @param {string[]} [nullableConditionKeys=[]] Array of condition keys for which null value is allowed
 * @returns {boolean}
 */
export const hasValidRawCondition = <T extends { [key: string]: any }>(conditions: { [P in keyof T]?: T[P] | null | undefined }, nullableConditionKeys?: string[]) => {
	const conditionKeys = Object.keys(conditions ?? {})

	return conditionKeys.some((conditionKey) => {
		return conditions[conditionKey] !== undefined && (conditions[conditionKey] !== null || (nullableConditionKeys && nullableConditionKeys.includes(conditionKey)))
	})
}

export const generateFakeUUID = (index: number | string) => {
	return `00000000-0000-0000-0000-${`${index}`.padStart(12, `0`)}`
}
