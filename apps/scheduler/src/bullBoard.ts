import http from 'node:http'
import path from 'node:path'
import { createBullBoard } from '@bull-board/api'
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter'
import { ExpressAdapter } from '@bull-board/express'
import express, { Router, Request, Response, NextFunction } from 'express'
import session from 'express-session'
import RedisStore from 'connect-redis'
import { ensureLoggedIn } from 'connect-ensure-login'
import passport from 'passport'
import { Strategy as LocalStrategy } from 'passport-local'
import config from 'config'

// connections
import { bullMQRedis } from '../../../packages/shared/src/services/redis/redis.bullmq'

// utils
import { bullMQLogger } from './utils/logger'
import { buildError } from '../../../packages/shared/src/utils/logger'
import { BULLMQ_ENTITIES, BULLMQ_ENTITY } from '../../../packages/shared/src/utils/enums'
import { CRON_BULLMQ_ENTITY } from './utils/enums'

// queues
import { queue as fileCleanupQueue } from './entities/fileCleanup'

const serverConfig = config.get('server')
const bullMQConfig = config.get('bullMQ')

const logger = bullMQLogger('dashboard')

const generateBullDashboard = (isAdmin: boolean) => {
	const serverAdapter = new ExpressAdapter().setBasePath('/bullmq')

	const queues = [{ queue: fileCleanupQueue, description: 'Cleanup of temporary or unused files' }]

	const isCronBullMQEntity = (entity: BULLMQ_ENTITY): entity is keyof typeof CRON_BULLMQ_ENTITY => entity in CRON_BULLMQ_ENTITY

	const bullMQAdapters = BULLMQ_ENTITIES.sort().map((entity) => {
		const queueData = queues.find((q) => q.queue.name === entity)

		if (!queueData) {
			throw new Error(`You probably forgot to add "${entity}" queue to bull board!`)
		}

		const cronTime = isCronBullMQEntity(entity) ? ` (runs at ${bullMQConfig.scheduledJobs[entity]})` : ''

		const bullMQAdapter = new BullMQAdapter(queueData.queue, {
			description: `${queueData.description}${cronTime}`,
			readOnlyMode: !isAdmin
		})

		return bullMQAdapter
	})

	if (BULLMQ_ENTITIES.length !== queues.length) {
		throw new Error('Queue provided multiple times to bull board!')
	}

	createBullBoard({ queues: bullMQAdapters, serverAdapter })

	return serverAdapter
}

const authRouter = () => {
	const router = Router()

	router.get('/login', (_req: Request, res: Response) => {
		res.render('login')
	})

	router.post('/login', passport.authenticate('local', { failureRedirect: '/bullmq/login' }), (_req: Request, res: Response) => {
		res.redirect('/bullmq')
	})

	return router
}

// eslint-disable-next-line import/prefer-default-export
export const startBullBoardServer = async () => {
	try {
		const app = express()

		// passport init
		app.use(
			session({
				secret: bullMQConfig.dashboard.sessionSecret,
				resave: true,
				saveUninitialized: true,
				store: new RedisStore({ client: bullMQRedis })
			})
		)
		passport.use(
			new LocalStrategy((username: string, password: string, cb: (error: Error | null, userCallback?: any) => void) => {
				logger.info(`User ${username} trying tu access bull board`)

				if (username === bullMQConfig.dashboard.username && password === bullMQConfig.dashboard.password) {
					return cb(null, { bullMQUser: 'bullmq-admin' })
				}

				return cb(null, false)
			})
		)
		passport.serializeUser((user, cb) => cb(null, user))
		passport.deserializeUser((user: any, cb) => cb(null, user))
		app.use(passport.initialize())
		app.use(passport.session())

		app.use(express.urlencoded({ extended: true }))
		app.use(express.json())
		app.set('views', path.join(__dirname, 'views', 'bull-board'))
		app.set('view engine', 'ejs')

		app.use('/bullmq', authRouter())

		// bull dashboard setup
		const adminServerAdapter = generateBullDashboard(true)
		const readonlyServerAdapter = generateBullDashboard(false)
		app.use('/bullmq', ensureLoggedIn({ redirectTo: '/bullmq/login' }), (req: Request & { user: { bullMQUser: string } }, res: Response, next: NextFunction) => {
			const isAdmin = req.user.bullMQUser === 'bullmq-admin'
			const adapter = isAdmin ? adminServerAdapter : readonlyServerAdapter
			return adapter.getRouter()(req, res, next)
		})

		// run http server
		const httpServer = http
			.createServer(app)
			.listen(bullMQConfig.dashboard.port)
			.on('listening', () => {
				// eslint-disable-next-line no-console
				console.log(`[${new Date().toISOString()}] BullBoard server started in ${serverConfig.env} mode at port ${bullMQConfig.dashboard.port}`.green)
			})

		return httpServer
	} catch (err) {
		// eslint-disable-next-line no-console
		console.log(`Error occurred while starting BullBoard server: ${err}`)

		logger.error(buildError(err))

		process.exit(1)

		return null
	}
}
