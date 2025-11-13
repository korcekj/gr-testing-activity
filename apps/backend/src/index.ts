import http from 'node:http'
import config from 'config'

// Run sync db models
import app from './app'

// connections
import { appSequelize } from '../../../packages/shared/src/services/db/db.app'
import { bullMQRedis } from '../../../packages/shared/src/services/redis/redis.bullmq'

const serverConfig = config.get('server')
const backendConfig = config.get('backend')

const httpServer = http
	.createServer(app)
	.listen(backendConfig.port)
	.on('listening', () => {
		// eslint-disable-next-line no-console
		console.log(`[${new Date().toISOString()}] Server started in ${serverConfig.env} mode at port ${backendConfig.port}`.green)
	})

const gracefulShutdown = async (signal: string) => {
	try {
		// eslint-disable-next-line no-console
		console.log(`[${new Date().toISOString()}] Received ${signal}, Closing server...`.green)

		// close http server
		await new Promise<void>((resolve, reject) => {
			httpServer.close(async (err) => {
				if (err) {
					return reject(err)
				}
				return resolve()
			})
		})
		// eslint-disable-next-line no-console
		console.log(`\tServer closed successfully`.green)

		// close redis connections
		await Promise.all([bullMQRedis.quit()])
		// eslint-disable-next-line no-console
		console.log(`\tRedis connections closed successfully`.green)

		// close database connections
		await Promise.all([appSequelize.close()])
		// eslint-disable-next-line no-console
		console.log(`\tDatabase connections closed successfully`.green)

		process.exit(0)
	} catch (err) {
		// eslint-disable-next-line no-console
		console.log(`Error during closing server`.red, err)
		process.exit(1)
	}
}

process.on('SIGINT', gracefulShutdown)
process.on('SIGTERM', gracefulShutdown)

export default httpServer
