import { Request, Response, NextFunction } from 'express'
import Joi from 'joi'
import { Op, Transaction } from 'sequelize'

import { formatUserDetail, getUserDetail, userDetailResponseSchema } from './get.user'

// connections
import { appModels, appSequelize } from '../../../../../../packages/shared/src/services/db/db.app'

// utils
import ResponseError from '../../../utils/ResponseError'
import { MESSAGE_TYPE } from '../../../utils/enums'
import { ALLOWED_LANGUAGES, FILE_CATEGORY } from '../../../../../../packages/shared/src/utils/enums'
import { countryCodeRequestResponseSchema, messagesResponseSchema, phoneRequestResponseSchema } from '../../../utils/joiSchemas'
import { buildValidateFilesError, validateFiles } from '../../../utils/validators/files'
import { buildValidatePhonesError, validatePhones } from '../../../utils/validators/phone'

export const requestSchema = Joi.object({
	body: Joi.object({
		firstName: Joi.string().max(100).trim().optional().allow(null),
		lastName: Joi.string().max(100).trim().optional().allow(null),
		phone: phoneRequestResponseSchema.optional().allow(null),
		phonePrefixCountryCode: countryCodeRequestResponseSchema.optional().allow(null),
		language: Joi.string()
			.valid(...ALLOWED_LANGUAGES)
			.optional(),
		imageID: Joi.string().uuid().optional().allow(null)
	}),
	query: Joi.object(),
	params: Joi.object({
		userID: Joi.string().uuid().required()
	})
})

export const responseSchema = Joi.object({
	user: userDetailResponseSchema,
	messages: messagesResponseSchema
})

type RequestType = Joi.extractType<typeof requestSchema>
type ResponseType = Joi.extractType<typeof responseSchema>

export const workflow = async (req: Request & RequestType, res: Response<ResponseType>, next: NextFunction) => {
	let transaction: Transaction | undefined
	try {
		const { params, body } = req
		const { User } = appModels

		const { error: phoneValidationError, result: normalizedPhones } = validatePhones([{ phone: body.phone, phonePrefixCountryCode: body.phonePrefixCountryCode }])
		if (phoneValidationError) {
			const error = buildValidatePhonesError(phoneValidationError)
			throw new ResponseError(error.code, error.message)
		}
		const [normalizedPhone] = normalizedPhones

		const user = await User.findByPk(params.userID)
		if (!user) {
			throw new ResponseError(404, 'error:User not found')
		}

		const validateFilesResult = await validateFiles([{ fileIDs: [body.imageID], fileCategory: FILE_CATEGORY.USER_IMAGE }])
		if (validateFilesResult.error) {
			const error = buildValidateFilesError(validateFilesResult.error)
			throw new ResponseError(error.code, error.message)
		}

		transaction = await appSequelize.transaction()

		await User.update(
			{
				firstName: body.firstName,
				lastName: body.lastName,
				phone: normalizedPhone,
				phonePrefixCountryCode: body.phonePrefixCountryCode,
				language: body.language,
				imageID: body.imageID
			},
			{
				where: {
					id: { [Op.eq]: params.userID }
				},
				transaction
			}
		)

		await transaction.commit()
		transaction = undefined

		// get user profile
		const userDetail = await getUserDetail(params.userID)
		if (!userDetail) {
			throw new ResponseError(404, 'error:User not found')
		}

		return res.json({
			user: formatUserDetail(userDetail),
			messages: [
				{
					type: MESSAGE_TYPE.SUCCESS,
					message: 'User was successfully modified'
				}
			]
		})
	} catch (error) {
		if (transaction) {
			await transaction.rollback()
		}
		return next(error)
	}
}
