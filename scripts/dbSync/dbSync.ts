import path from 'node:path'
import { Umzug, memoryStorage, SequelizeStorage, UmzugOptions, MigrationParams } from 'umzug'
import { QueryInterface, Sequelize } from 'sequelize'
import { replace } from 'lodash'
import cls from 'cls-hooked'

import { initSequelize as sequelize, initModels as models } from '../../packages/shared/src/services/db/db.init'
import { Models } from '../../packages/shared/src/db/models/index.models'

const namespace = cls.createNamespace('sequelize-transaction')
Sequelize.useCLS(namespace)

const umzugLogger = {
	info: (message: { name: string; event: string; durationSeconds: number }) => {
		if (message.event === 'migrating') {
			// eslint-disable-next-line no-console
			console.log(`== ${replace(message.name, '.ts', '')}: ${message.event} =======`)
		} else if (message.event === 'migrated') {
			// eslint-disable-next-line no-console
			console.log(`== ${replace(message.name, '.ts', '')}: ${message.event} (${message.durationSeconds.toFixed(3)}s)`)
			// eslint-disable-next-line no-console
			console.log()
		} else {
			// eslint-disable-next-line no-console
			console.log(message)
		}
	},
	// eslint-disable-next-line no-console
	debug: console.log,
	// eslint-disable-next-line no-console
	error: console.log,
	// eslint-disable-next-line no-console
	warn: console.log
}

const printLog = (log: string, logging: boolean) => {
	if (logging) {
		// eslint-disable-next-line no-console
		console.log(log)
	}
}

type UmzugMigrationContext = QueryInterface
type UmzugSeederContext = {
	queryInterface: QueryInterface
	models: Models
}
type UmzugContext = UmzugMigrationContext | UmzugSeederContext

const migrationsGlobResolver = (params: MigrationParams<UmzugContext>) => {
	if (!params.path) {
		// this case should never happen when using glob option, since it reads the files (which have the path)
		throw new Error(`migration path not specified for migration "${params.name}"`)
	}

	// eslint-disable-next-line @typescript-eslint/no-var-requires, import/no-dynamic-require, global-require
	const migration = require(params.path)

	// Adjust the migration from the new signature to the v2 signature, making easier to upgrade to v3
	return {
		name: params.name.endsWith('.js') ? params.name.replace('.js', '.ts') : params.name,
		up: async () => migration.up(params.context),
		down: async () => migration.down(params.context)
	}
}

const generateUmzug = <Ctx extends UmzugContext>(options: UmzugOptions<Ctx>) => {
	const umzugParent = new Umzug(options)

	// get all options from parent
	// get all migrations loaded by parent and sort them by name (as they would be in same folder)
	// return this new umzug
	const umzug = new Umzug({
		...umzugParent.options,
		migrations: async (context) => {
			const migrations = [...(await umzugParent.migrations(context))]
			migrations.sort((a, b) => {
				return a.name.localeCompare(b.name)
			})

			return migrations
		}
	})

	return umzug
}

// eslint-disable-next-line import/prefer-default-export
export const dbSync = async (
	steps: {
		'migrate:before'?: 'deps' | 'all' | false
		sync?: 'force' | boolean
		'migrate:after'?: 'deps' | 'all' | false
		'seed:prod'?: boolean
		'seed:test'?: boolean
	},
	logging = true
) => {
	try {
		const sequelizeMetaStorage = new SequelizeStorage({ sequelize })
		const sequelizeDataStorage = new SequelizeStorage({ sequelize, modelName: 'SequelizeData' })

		const sequelizeTransactionFunction = sequelize.transaction

		// execute beforeSync migrations in single transaction
		if (steps['migrate:before'] === 'all' || steps['migrate:before'] === 'deps') {
			await sequelize.transaction(async () => {
				try {
					// NOTE: override transaction method to prohibit creating local transactions in migrations
					sequelize.transaction = async () => {
						throw new Error('Do not use local transaction in migration cause all migrations run in single global transaction')
					}

					printLog('db-sync -> before-sync migrations started'.yellow, logging)

					let afterSyncMigrationsGlob = ''
					if (steps['migrate:before'] === 'deps') {
						afterSyncMigrationsGlob = path.resolve(process.cwd(), 'packages', 'shared', 'src', 'db', 'migrations', 'beforeSyncDb', 'dependency', '*.{ts,js}')
					} else {
						afterSyncMigrationsGlob = path.resolve(process.cwd(), 'packages', 'shared', 'src', 'db', 'migrations', 'beforeSyncDb', '**', '*.{ts,js}')
					}

					const umzugBeforeSyncMigrations = generateUmzug({
						storage: sequelizeMetaStorage,
						context: sequelize.getQueryInterface(),
						migrations: {
							// NOTE: path is transformed to unix style cause of bug in glob -> https://github.com/isaacs/node-glob/issues/467
							glob: afterSyncMigrationsGlob.replaceAll('\\', '/'),
							resolve: migrationsGlobResolver
						},
						logger: logging ? umzugLogger : undefined
					})
					const umzugBeforeSyncMigrationsResult = await umzugBeforeSyncMigrations.up()

					if (!umzugBeforeSyncMigrationsResult.length) {
						printLog('== No migrations were executed, database was already up to date', logging)
					}

					sequelize.transaction = sequelizeTransactionFunction

					printLog('db-sync -> before-sync migrations finished\n'.yellow, logging)

					return await Promise.resolve()
				} catch (err) {
					return Promise.reject(err)
				}
			})
		}

		// execute sequelize sync
		if (steps.sync) {
			printLog('db-sync -> sequelize-sync started'.yellow, logging)

			// NOTE: do not wrap sync into single transaction cause of this issue: https://stackoverflow.com/questions/65130629/new-enum-values-must-be-committed-before-they-can-be-used
			if (steps.sync === 'force') {
				await sequelize.sync({ force: true })
			} else {
				await sequelize.sync()
			}

			printLog('db-sync -> sequelize-sync finished\n'.yellow, logging)
		}

		// execute afterSync migrations and seeds (production and test) in single transaction
		if (steps['migrate:after'] || steps['seed:prod'] || steps['seed:test']) {
			await sequelize.transaction(async () => {
				try {
					// NOTE: override transaction method to prohibit creating local transactions in migrations
					sequelize.transaction = async () => {
						throw new Error('Do not use local transaction in migration cause all migrations run in single global transaction')
					}

					// execute afterSync migrations
					if (steps['migrate:after'] === 'all' || steps['migrate:after'] === 'deps') {
						printLog('db-sync -> after-sync migrations started'.yellow, logging)

						let afterSyncMigrationsGlob = ''
						if (steps['migrate:after'] === 'deps') {
							afterSyncMigrationsGlob = path.resolve(process.cwd(), 'packages', 'shared', 'src', 'db', 'migrations', 'afterSyncDb', 'dependency', '*.{ts,js}')
						} else {
							afterSyncMigrationsGlob = path.resolve(process.cwd(), 'packages', 'shared', 'src', 'db', 'migrations', 'afterSyncDb', '**', '!(templates)', '*.{ts,js}')
						}

						const umzugAfterSyncMigrations = generateUmzug({
							storage: sequelizeMetaStorage,
							context: sequelize.getQueryInterface(),
							migrations: {
								// NOTE: path is transformed to unix style cause of bug in glob -> https://github.com/isaacs/node-glob/issues/467
								glob: [afterSyncMigrationsGlob.replaceAll('\\', '/'), { ignore: 'templates/**/*' }],
								resolve: migrationsGlobResolver
							},
							logger: logging ? umzugLogger : undefined
						})
						const umzugAfterSyncMigrationsResult = await umzugAfterSyncMigrations.up()

						if (!umzugAfterSyncMigrationsResult.length) {
							printLog('== No migrations were executed, database was already up to date', logging)
						}

						printLog('db-sync -> after-sync migrations finished\n'.yellow, logging)
					}

					// execute production seeds
					if (steps['seed:prod']) {
						printLog('db-sync -> production seeds started'.yellow, logging)

						const umzugProductionSeeds = generateUmzug({
							storage: sequelizeDataStorage,
							context: {
								queryInterface: sequelize.getQueryInterface(),
								models
							},
							migrations: {
								// NOTE: path is transformed to unix style cause of bug in glob -> https://github.com/isaacs/node-glob/issues/467
								glob: path.resolve(process.cwd(), 'packages', 'shared', 'src', 'db', 'seeders', 'production', '*.{ts,js}').replaceAll('\\', '/'),
								resolve: migrationsGlobResolver
							},
							logger: logging ? umzugLogger : undefined
						})
						const umzugProductionSeedsResult = await umzugProductionSeeds.up()

						if (!umzugProductionSeedsResult.length) {
							printLog('== No seeds were executed, database was already up to date', logging)
						}

						printLog('db-sync -> production seeds finished\n'.yellow, logging)
					}

					// execute development seeds
					if (steps['seed:test']) {
						printLog('db-sync -> development seeds started'.yellow, logging)

						const umzugDevelopmentSeeds = generateUmzug({
							storage: memoryStorage(),
							context: {
								queryInterface: sequelize.getQueryInterface(),
								models
							},
							migrations: {
								// NOTE: path is transformed to unix style cause of bug in glob -> https://github.com/isaacs/node-glob/issues/467
								glob: path.resolve(process.cwd(), 'packages', 'shared', 'src', 'db', 'seeders', 'test', '*.{ts,js}').replaceAll('\\', '/'),
								resolve: migrationsGlobResolver
							},
							logger: logging ? umzugLogger : undefined
						})
						const umzugDevelopmentSeedsResult = await umzugDevelopmentSeeds.up()

						if (!umzugDevelopmentSeedsResult.length) {
							printLog('== No seeds were executed, database was already up to date', logging)
						}

						printLog('db-sync -> development seeds finished\n'.yellow, logging)
					}

					return await Promise.resolve()
				} catch (err) {
					return Promise.reject(err)
				}
			})
		}

		await sequelize.close()

		printLog('Database sync was successfully performed'.green, logging)

		return await Promise.resolve()
	} catch (err) {
		// eslint-disable-next-line no-console
		console.log(`Unable to perform database sync: ${err}`.red)
		return Promise.reject(err)
	}
}
