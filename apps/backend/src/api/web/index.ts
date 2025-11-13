import { Router } from 'express'

import responseVersionMiddleware from '../../middlewares/versionMiddleware'

import UsersRouter from './users'
import CmsRouter from './cms'

const router = Router()

export default () => {
	router.use(responseVersionMiddleware)

	router.use('/users', UsersRouter())

	router.use('/cms', CmsRouter())

	return router
}
