import { Router } from 'express'

// middlewares
import validationMiddleware from '../../../middlewares/validationMiddleware'

// endpoints
import * as getUsers from './get.users'
import * as getUser from './get.user'
import * as postUser from './post.user'
import * as patchUser from './patch.user'

const router = Router()

export default () => {
	router.get('/', validationMiddleware(getUsers.requestSchema), getUsers.workflow)

	router.get('/:userID', validationMiddleware(getUser.requestSchema), getUser.workflow)

	router.post('/', validationMiddleware(postUser.requestSchema), postUser.workflow)

	router.patch('/:userID', validationMiddleware(patchUser.requestSchema), patchUser.workflow)

	return router
}
