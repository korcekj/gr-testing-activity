import { parsePhoneNumber } from 'awesome-phonenumber'
import { some } from 'lodash'

export enum VALIDATE_PHONE_ERROR {
	INVALID_PHONE = 'INVALID_PHONE',
	INCOMPLETE_PHONE_NUMBER = 'INCOMPLETE_PHONE_NUMBER'
}

type INormalizedPhoneNumber<TPresence extends string | null | undefined> = TPresence extends string
	? {
			phone: string
			phonePrefixCountryCode: string
		}
	: {
			phone: null | undefined
			phonePrefixCountryCode: null | undefined
		}

/**
 * Validates phone numbers
 * @param {{ phonePrefixCountryCode: string; phone: string }[] | undefined} phoneNumbers
 * @returns {{ result?: never; error: VALIDATE_PHONE_ERROR } | { result: { phone: string; phonePrefixCountryCode: string }[]; error?: never }}
 */
export const validatePhones = <TPresence extends string | null | undefined>(phoneNumbers: { phonePrefixCountryCode: TPresence; phone: TPresence }[] | undefined) => {
	// if phone number contains only one of these two attributes, throw error
	const phoneNumbersData: INormalizedPhoneNumber<TPresence>[] = []
	const hasIncompletePhoneNumber = some(phoneNumbers, (phoneNumber) => {
		const { phonePrefixCountryCode, phone } = phoneNumber

		if ((phonePrefixCountryCode && !phone) || (!phonePrefixCountryCode && phone)) {
			return true
		}

		phoneNumbersData.push({
			phonePrefixCountryCode,
			phone
		} as INormalizedPhoneNumber<TPresence>)

		return false
	})

	if (hasIncompletePhoneNumber) {
		return {
			error: VALIDATE_PHONE_ERROR.INCOMPLETE_PHONE_NUMBER
		}
	}

	// validate phone numbers
	const normalizedPhoneNumbers: INormalizedPhoneNumber<TPresence>[] = []
	const hasInvalidPhone = phoneNumbersData.some((phoneNumberData) => {
		const { phonePrefixCountryCode, phone } = phoneNumberData

		// skip validation if both phone and phonePrefixCountryCode are null
		if (!phone && !phonePrefixCountryCode) {
			normalizedPhoneNumbers.push({
				phone,
				phonePrefixCountryCode
			} as INormalizedPhoneNumber<TPresence>)

			return false
		}

		const phoneNumber = parsePhoneNumber(phone, { regionCode: phonePrefixCountryCode })

		if (phoneNumber.valid) {
			normalizedPhoneNumbers.push({
				phone: phoneNumber.number.significant,
				phonePrefixCountryCode
			} as INormalizedPhoneNumber<TPresence>)
		}

		return !phoneNumber.valid
	})

	if (hasInvalidPhone) {
		return {
			error: VALIDATE_PHONE_ERROR.INVALID_PHONE
		}
	}

	return {
		result: normalizedPhoneNumbers
	}
}

/**
 * Gets translated error
 * @param {VALIDATE_PHONE_ERROR} error
 * @returns {{ code: number, message: string }}
 */
export const buildValidatePhonesError = (error: VALIDATE_PHONE_ERROR) => {
	if (error === VALIDATE_PHONE_ERROR.INVALID_PHONE) {
		return { code: 409, message: 'error:The phone number is not valid' }
	}
	if (error === VALIDATE_PHONE_ERROR.INCOMPLETE_PHONE_NUMBER) {
		return { code: 409, message: 'error:Both "phonePrefixCountryCode" and "phone" attributes must be provided for the phone number' }
	}

	return { code: 500, message: `unknown validatePhones error - ${error}` }
}
