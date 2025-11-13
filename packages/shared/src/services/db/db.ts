import highlight from 'cli-highlight'
import config from 'config'
import { forEach, cloneDeep } from 'lodash'
import { Sequelize, Options } from 'sequelize'

import { buildModels } from '../../db/models'
import { Models } from '../../db/models/index.models'

// utils
import { ENV } from '../../utils/enums'

const serverConfig = config.get('server')

const buildAndAssociateModels = (sequelize: Sequelize) => {
	const models = buildModels(sequelize)

	forEach(models, (model) => {
		if (model.associate) {
			model.associate(models)
		}
	})

	return models
}

// eslint-disable-next-line import/prefer-default-export
export abstract class DbConnection {
	public sequelize: Sequelize
	public models: Models

	constructor(pOptions: Options, pType: 'app' | 'init') {
		const options = cloneDeep(pOptions)

		if (options.logging) {
			options.logging = (log: string) => {
				// eslint-disable-next-line no-console
				console.log(highlight(log, { language: 'sql', ignoreIllegals: true, theme: 'code' }))
			}
		}

		options.dialectOptions = {
			...options.dialectOptions,
			application_name: `${pType}-${serverConfig.hostname}`
		}

		this.sequelize = new Sequelize(options)

		// test connection
		this.sequelize
			.authenticate()
			.then(() => {
				if (serverConfig.env !== ENV.test) {
					// eslint-disable-next-line no-console
					console.log(`[${new Date().toISOString()}] Postgres (${pType}) connection has been established successfully`.green)
				}
			})
			.catch((err) => {
				// eslint-disable-next-line no-console
				console.log(`[${new Date().toISOString()}] Postgres (${pType}) unable to connect: ${err}`.red)
			})

		// build and associate models
		this.models = buildAndAssociateModels(this.sequelize)
	}
}
