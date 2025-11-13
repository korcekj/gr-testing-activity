import { Options } from 'sequelize'
import config from 'config'

import { DbConnection } from './db'

const databaseConfig = config.get('database')

/**
 * Singleton Design Pattern
 */
class InitDbConnection extends DbConnection {
	static #instance: InitDbConnection

	// Static Class Blocks
	static {
		if (!this.#instance) {
			const { options } = databaseConfig.init

			this.#instance = new InitDbConnection(options)
		}
	}

	private constructor(options: Options) {
		super(options, 'init')
	}

	public static get instance() {
		return this.#instance
	}
}

const { sequelize: initSequelize, models: initModels } = InitDbConnection.instance

export { initSequelize, initModels }
