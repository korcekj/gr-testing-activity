import { Request, Response, NextFunction } from 'express'
import Joi from 'joi'
import dayjs from 'dayjs'

// connections
import { appModels } from '../../../../../../packages/shared/src/services/db/db.app'

// utils
import ResponseError from '../../../utils/ResponseError'
import { countryCodeRequestResponseSchema, imageFileResponseSchema, phoneRequestResponseSchema } from '../../../utils/joiSchemas'
import { ALLOWED_LANGUAGES } from '../../../../../../packages/shared/src/utils/enums'

// services
import { buildImageFileResponse } from '../../../../../../packages/shared/src/services/fileService'

// types
import { UserModel } from '../../../../../../packages/shared/src/db/models/public/user'

export const requestSchema = Joi.object({
	body: Joi.object(),
	query: Joi.object(),
	params: Joi.object({
		userID: Joi.string().uuid().required()
	})
})

export const userDetailResponseSchema = Joi.object({
	id: Joi.string().uuid().required(),
	email: Joi.string().max(255).optional(),
	firstName: Joi.string().max(100).optional(),
	lastName: Joi.string().max(100).optional(),
	phone: phoneRequestResponseSchema.optional(),
	phonePrefixCountryCode: countryCodeRequestResponseSchema.optional(),
	language: Joi.string()
		.valid(...ALLOWED_LANGUAGES)
		.optional(),
	image: imageFileResponseSchema.optional(),
	createdAt: Joi.string().isoDate().required(),
	updatedAt: Joi.string().isoDate().required(),
	deletedAt: Joi.string().isoDate().optional()
}).required()

export const responseSchema = Joi.object({
	user: userDetailResponseSchema
})

type RequestType = Joi.extractType<typeof requestSchema>
type ResponseType = Joi.extractType<typeof responseSchema>

export const getUserDetail = (userID: string) => {
	const { User, File } = appModels

	return User.findByPk(userID, {
		include: [
			{
				model: File,
				as: 'image',
				attributes: ['id', 'path', 'name']
			}
		]
	})
}

export const formatUserDetail = (user: UserModel) => {
	return {
		id: user.id,
		email: user.email ?? undefined,
		firstName: user.firstName ?? undefined,
		lastName: user.lastName ?? undefined,
		phone: user.phone ?? undefined,
		phonePrefixCountryCode: user.phonePrefixCountryCode ?? undefined,
		language: user.language ?? undefined,
		image: user.image ? buildImageFileResponse(user.image.id, user.image.name, user.image.path) : undefined,
		createdAt: dayjs(user.createdAt).toISOString(),
		updatedAt: dayjs(user.updatedAt).toISOString(),
		deletedAt: user.deletedAt ? dayjs(user.deletedAt).toISOString() : undefined
	}
}

export const workflow = async (req: Request & RequestType, res: Response<ResponseType>, next: NextFunction) => {
	try {
		const { params } = req

		const userDetail = await getUserDetail(params.userID)
		if (!userDetail) {
			throw new ResponseError(404, 'error:User not found')
		}

		return res.json({
			user: formatUserDetail(userDetail)
		})
	} catch (error) {
		return next(error)
	}
}
