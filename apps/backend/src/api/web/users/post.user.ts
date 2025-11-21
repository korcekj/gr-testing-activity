import { Request, Response, NextFunction } from 'express'
import Joi from 'joi'
import { Op, Transaction } from 'sequelize'

// connections
import { appSequelize, appModels } from '../../../../../../packages/shared/src/services/db/db.app'

// utils
import ResponseError from '../../../utils/ResponseError'
import { countryCodeRequestResponseSchema, messagesResponseSchema, phoneRequestResponseSchema } from '../../../utils/joiSchemas'
import { emailSchema } from '../../../../../../packages/shared/src/utils/joiSchemas'
import { MESSAGE_TYPE } from '../../../utils/enums'
import { FILE_CATEGORY } from '../../../../../../packages/shared/src/utils/enums'
import { buildValidateFilesError, validateFiles } from '../../../utils/validators/files'
import { buildValidatePhonesError, validatePhones } from '../../../utils/validators/phone'

export const requestSchema = Joi.object({
	body: Joi.object({
		email: emailSchema.required(),
		phone: phoneRequestResponseSchema.optional().allow(null),
		phonePrefixCountryCode: countryCodeRequestResponseSchema.optional().allow(null),
		imageID: Joi.string().uuid().optional().allow(null)
	}),
	query: Joi.object(),
	params: Joi.object()
})

export const responseSchema = Joi.object({
	user: Joi.object({
		id: Joi.string().uuid().required()
	}).required(),
	messages: messagesResponseSchema
})

type RequestType = Joi.extractType<typeof requestSchema>
type ResponseType = Joi.extractType<typeof responseSchema>

export const workflow = async (req: Request & RequestType, res: Response<ResponseType>, next: NextFunction) => {
	let transaction: Transaction | undefined
	try {
		const { body } = req
		const { User } = appModels

		const { error: phoneValidationError, result: normalizedPhones } = validatePhones([{ phone: body.phone, phonePrefixCountryCode: body.phonePrefixCountryCode }])
		if (phoneValidationError) {
			const error = buildValidatePhonesError(phoneValidationError)
			throw new ResponseError(error.code, error.message)
		}
		const [normalizedPhone] = normalizedPhones

		const sameEmailUser = await User.findOne({
			where: {
				email: { [Op.eq]: body.email }
			}
		})
		if (sameEmailUser) {
			throw new ResponseError(409, 'error:A user with the specified email address already exists')
		}

		const validateFilesResult = await validateFiles([{ fileIDs: [body.imageID], fileCategory: FILE_CATEGORY.USER_IMAGE }])
		if (validateFilesResult.error) {
			const error = buildValidateFilesError(validateFilesResult.error)
			throw new ResponseError(error.code, error.message)
		}

		transaction = await appSequelize.transaction()

		const user = await User.create(
			{
				email: body.email,
				phone: normalizedPhone.phone, // store normalized phone
				phonePrefixCountryCode: normalizedPhone.phonePrefixCountryCode, // store normalized phone prefix country code
				imageID: body.imageID
			},
			{ transaction } // use transaction
		)

		await transaction.commit()
		transaction = undefined

		return res.json({
			user: {
				id: user.id
			},
			messages: [
				{
					type: MESSAGE_TYPE.SUCCESS,
					message: 'User was successfully created'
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
