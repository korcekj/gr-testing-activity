import { Router } from 'express'

import WebRouter from './web'

const router = Router()

export default () => {
	router.use('/web', WebRouter())

	return router
}
