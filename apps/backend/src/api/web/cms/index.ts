import { Router } from 'express'

// middlewares
import validationMiddleware from '../../../middlewares/validationMiddleware'

// endpoints
import * as getDashboardBanner from './get.dashboardBanner'

const router = Router()

export default () => {
	router.get('/dashboard-banner', validationMiddleware(getDashboardBanner.requestSchema), getDashboardBanner.workflow)

	return router
}
