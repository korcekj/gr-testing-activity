/* eslint-disable @typescript-eslint/no-var-requires */
import rewiremock from 'rewiremock'

// NOTE: setup mocks before importing anything, so they are used correctly
// NOTE: if mocks should be used, this is the place to enable them

rewiremock.enable()

/* eslint-disable import/first */
import { QueryTypes, Sequelize } from 'sequelize'
import config from 'config'

import { databaseBaseName, testDatabaseWorkerName } from '../config/test'

import { dbSync } from '../scripts/dbSync/dbSync'

// connections
import { bullMQRedis } from '../packages/shared/src/services/redis/redis.bullmq'

// utils
import { ENV } from '../packages/shared/src/utils/enums'
/* eslint-enable import/first */

if (process.env.NODE_ENV !== ENV.test) {
	throw new Error(`tests should be running with NODE_ENV=${ENV.test}, now running with ${process.env.NODE_ENV}`)
}

const databaseConfig = config.get('database')

export const mochaGlobalSetup = async () => {
	try {
		const allowedHosts = ['127.0.0.1', 'localhost', 'host.docker.internal']

		const hasAllowedDbHostUrl = allowedHosts.some((allowedHost) => databaseConfig.init.options.host.includes(allowedHost))
		if (!hasAllowedDbHostUrl) {
			throw new Error(`WARNING! You must use local db url in tests (${allowedHosts.join(', ')})`)
		}
		if (!databaseBaseName.startsWith('datab_test')) {
			throw new Error(`WARNING! Your database is not datab_test but ${databaseBaseName}`)
		}

		const hasAllowedRedisHostUrl = allowedHosts.some((allowedHost) => bullMQRedis.options.host?.includes(allowedHost))
		if (!hasAllowedRedisHostUrl) {
			throw new Error(`WARNING! You must use local redis url in tests (${allowedHosts.join(', ')})`)
		}

		await dbSync(
			{
				'migrate:before': 'deps',
				sync: 'force',
				'migrate:after': 'deps',
				'seed:prod': true,
				'seed:test': true
			},
			false
		)

		return await Promise.resolve()
	} catch (err) {
		// eslint-disable-next-line no-console
		console.log('mochaGlobalSetup error: ', err)
		return Promise.reject(err)
	}
}

export async function mochaGlobalTeardown() {
	try {
		const connection = new Sequelize({
			...databaseConfig.init.options,
			database: 'postgres',
			logging: false
		})

		// remove test databases after all test finished
		const testDatabases: { datname: string }[] = await connection.query(
			/* SQL */ `SELECT "datname" FROM "pg_database" WHERE "datname" LIKE '${databaseConfig.init.options.database}_%'`,
			{
				type: QueryTypes.SELECT
			}
		)
		await Promise.all(testDatabases.map((testDatabase) => connection.query(/* SQL */ `DROP DATABASE IF EXISTS "${testDatabase.datname}" WITH ( FORCE )`)))

		await Promise.all([
			// close connection to sequelize
			connection.close(),
			// close connections to redis
			bullMQRedis.quit()
		])
		return await Promise.resolve()
	} catch (err) {
		// eslint-disable-next-line no-console
		console.log('mochaGlobalTeardown error: ', err)
		return Promise.reject(err)
	}
}

export const mochaHooks = async () => {
	const workerID = process.env.MOCHA_WORKER_ID ? parseInt(process.env.MOCHA_WORKER_ID, 10) : null

	// NOTE: run code below only for workers
	if (workerID !== null) {
		try {
			const redisID = workerID + 1
			// choose logical redis db for connections
			// issue: if + 1 is not added to worked ID, default logical redis db is in use, which causes sending of emails from tests
			await Promise.all([bullMQRedis.select(redisID)])

			return {
				async beforeAll() {
					try {
						const connection = new Sequelize({
							...databaseConfig.init.options,
							database: 'postgres',
							logging: false
						})
						await Promise.all([
							// drop test database for worker
							connection.query(/* SQL */ `DROP DATABASE IF EXISTS "${testDatabaseWorkerName}" WITH ( FORCE )`),
							// flush redis
							bullMQRedis.flushdb()
						])

						// create test database for worker
						await connection.query(/* SQL */ `CREATE DATABASE "${testDatabaseWorkerName}" TEMPLATE "${databaseBaseName}"`)
						await connection.close()

						return await Promise.resolve()
					} catch (err) {
						// eslint-disable-next-line no-console
						console.log('beforeAll error: ', err)
						return Promise.reject(err)
					}
				}
			}
		} catch (err) {
			// eslint-disable-next-line no-console
			console.log('mochaHooks error: ', err)
			return Promise.reject(err)
		}
	}

	return {}
}
