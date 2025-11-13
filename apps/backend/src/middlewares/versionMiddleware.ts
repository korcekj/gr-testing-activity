import { Request, Response, NextFunction } from 'express'
import config from 'config'

const npmConfig = config.get('npm')

export default function responseVersionMiddleware(_req: Request, res: Response, next: NextFunction) {
	try {
		res.header('x-api-version', npmConfig.packageVersion)

		return next()
	} catch (err) {
		return next(err)
	}
}
