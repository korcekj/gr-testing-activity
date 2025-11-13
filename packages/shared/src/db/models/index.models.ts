import { Sequelize } from 'sequelize'

// main models
import defineUser from './public/user'
import defineFile from './public/file'

const modelsBuilder = (instance: Sequelize) => ({
	// main models
	User: defineUser(instance, 'user'),
	File: defineFile(instance, 'file')
})

type Models = ReturnType<typeof modelsBuilder>

export { modelsBuilder }
export type { Models }
