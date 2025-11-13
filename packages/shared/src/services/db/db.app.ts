import { Options } from 'sequelize'
import config from 'config'

import { DbConnection } from './db'

const databaseConfig = config.get('database')

/**
 * Singleton Design Pattern
 */
class AppDbConnection extends DbConnection {
	static #instance: AppDbConnection

	// Static Class Blocks
	static {
		if (!this.#instance) {
			const { options } = databaseConfig.app

			this.#instance = new AppDbConnection(options)
		}
	}

	private constructor(options: Options) {
		super(options, 'app')
	}

	public static get instance() {
		return this.#instance
	}
}

const { sequelize: appSequelize, models: appModels } = AppDbConnection.instance

export { appSequelize, appModels }
