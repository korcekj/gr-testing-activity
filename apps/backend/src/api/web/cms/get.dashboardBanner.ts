import { Request, Response, NextFunction } from 'express'
import Joi from 'joi'

// utils
import ResponseError from '../../../utils/ResponseError'
import { signedIntegerSchema } from '../../../../../../packages/shared/src/utils/joiSchemas'
import logger from '../../../utils/logger'

// services
import cms from '../../../../../../packages/shared/src/services/external/cms/cms'

export const requestSchema = Joi.object({
	body: Joi.object(),
	query: Joi.object(),
	params: Joi.object()
})

export const responseSchema = Joi.object({
	id: signedIntegerSchema.required(),
	title: Joi.string().required(),
	image: Joi.object({
		id: signedIntegerSchema.required(),
		name: Joi.string().required(),
		url: Joi.string().required(),
		altText: Joi.string().optional()
	})
})

type RequestType = Joi.extractType<typeof requestSchema>
type ResponseType = Joi.extractType<typeof responseSchema>

export const workflow = async (_req: Request & RequestType, res: Response<ResponseType>, next: NextFunction) => {
	try {
		let dashboardBanner
		try {
			const dashboardBannerCmsResponse = await cms.getDashboardBanner()

			dashboardBanner = dashboardBannerCmsResponse.data
		} catch (err) {
			logger.error('Error fetching dashboard banner from CMS', { error: err })
		}

		if (!dashboardBanner) {
			throw new ResponseError(404, 'error:Dashboard banner not found')
		}

		return res.json({
			id: dashboardBanner.id,
			title: dashboardBanner.title,
			image: {
				id: dashboardBanner.image.id,
				name: dashboardBanner.image.name,
				url: dashboardBanner.image.url,
				altText: dashboardBanner.image.altText ?? undefined
			}
		})
	} catch (error) {
		return next(error)
	}
}
