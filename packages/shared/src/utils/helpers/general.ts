import mime from 'mime-types'
import slugify from 'slugify'

// utils
import { removeCharsSlugRegex } from '../regex'

/**
 * Masks provided token
 * @param {string} token token to be masked
 * @returns {string} masked token
 * - in case of JWT = header.payload.****
 * - in case of non JWT = [startChars]****[endChars]
 */
export const maskToken = (token: string): string => {
	const mask = '*****'

	if (!token) {
		return mask
	}

	const visiblePart = 5
	let result = ''

	if (token.length < 2 * visiblePart + 5) {
		return mask
	}

	const splittedToken = token.split('.')

	if (splittedToken.length === 3) {
		result = `${splittedToken[0]}.${splittedToken[1]}.${mask}`
	} else {
		result = `${token.substring(0, visiblePart)}${mask}${token.substring(token.length - visiblePart)}`
	}

	return result
}

/**
 * Creates slug form from value
 * @param {string} value
 * @param {string} [separator='-']
 * @returns {string} slug form if value is provided, else empty string
 */
export const createSlug = (value?: string | null, separator = '-') => {
	if (value) {
		return slugify(value, {
			remove: removeCharsSlugRegex,
			replacement: separator,
			lower: true
		})
	}
	return ''
}

export const formatPhonePrefix = (phonePrefix: string) => `+${phonePrefix}`

/**
 * Builds fullName from provided firstName and lastName
 * @param {string} firstName
 * @param {string} lastName
 * @returns {string}
 */
export const buildFullName = (firstName: string | null, lastName: string | null) => [firstName, lastName].join(' ').trim()

/**
 * Extracts content type from provided path.
 * Overrides native mime.lookup function to throw error in case of unknown content type
 * @param {string} path
 * @returns {string}
 */
export const mimeLookupStrict = (path: string) => {
	const contentType = mime.lookup(path)

	if (!contentType) {
		throw new Error(`not able to parse content type for path: ${path}`)
	}

	return contentType
}
