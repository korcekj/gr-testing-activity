import path from 'node:path'
import fs from 'node:fs'
import { Sequelize } from 'sequelize'

import { modelsBuilder } from './index.models'

const buildModels = (sequelize: Sequelize) => {
	const models = modelsBuilder(sequelize)

	// get all models
	const publicModelFiles = fs.readdirSync(path.join(__dirname, 'public'))

	if (Object.keys(models).length !== publicModelFiles.length) {
		throw new Error('You probably forgot import database model!')
	}

	return models
}

// eslint-disable-next-line import/prefer-default-export
export { buildModels }
