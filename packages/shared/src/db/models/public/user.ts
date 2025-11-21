import { Model, Sequelize, DataTypes, UpdateOptions } from 'sequelize'

// utils
import { buildFullName } from '../../../utils/helpers/general'
import { slugAutoUpdateWrapper } from '../../../utils/helpers/database'
import { ALLOWED_LANGUAGE, ALLOWED_LANGUAGES } from '../../../utils/enums'

import { FileModel } from './file'

export interface UserModel extends Model {
	id: string
	email: string | null
	emailSlug: string | null
	firstName: string | null
	firstNameSlug: string | null
	lastName: string | null
	lastNameSlug: string | null
	phone: string | null
	phonePrefixCountryCode: string | null
	language: ALLOWED_LANGUAGE | null
	// foreign keys
	imageID: string | null
	image: FileModel | null
	// metadata
	createdAt: string
	updatedAt: string
	deletedAt: string | null
	// virtual attributes
	fullName: string | null
}

export default (sequelize: Sequelize, modelName: string) => {
	const UserModelCtor = sequelize.define<UserModel>(
		modelName,
		{
			id: {
				type: DataTypes.UUID,
				allowNull: false,
				primaryKey: true,
				defaultValue: DataTypes.UUIDV4 // generate a random UUID by default
			},
			email: {
				type: DataTypes.TEXT,
				allowNull: true
			},
			emailSlug: {
				type: DataTypes.TEXT,
				allowNull: true
			},
			firstName: {
				type: DataTypes.TEXT,
				allowNull: true
			},
			firstNameSlug: {
				type: DataTypes.TEXT,
				allowNull: true
			},
			lastName: {
				type: DataTypes.TEXT,
				allowNull: true
			},
			lastNameSlug: {
				type: DataTypes.TEXT,
				allowNull: true
			},
			phone: {
				type: DataTypes.TEXT,
				allowNull: true
			},
			phonePrefixCountryCode: {
				type: DataTypes.CHAR(2),
				allowNull: true
			},
			language: {
				type: DataTypes.ENUM(...ALLOWED_LANGUAGES),
				allowNull: true
			},
			// foreign keys
			imageID: {
				type: DataTypes.UUID,
				allowNull: true
			},
			// virtual attributes
			fullName: {
				type: DataTypes.VIRTUAL,
				get() {
					return buildFullName(this.firstName, this.lastName) || null
				}
			}
		},
		{
			paranoid: true,
			timestamps: true,
			tableName: 'users',
			hooks: {
				beforeValidate: (user, options) => {
					slugAutoUpdateWrapper(user, options)
				},
				beforeCreate: (user, options) => {
					slugAutoUpdateWrapper(user, options)
				},
				beforeUpdate: (user, options) => {
					slugAutoUpdateWrapper(user, options)
				},
				beforeBulkCreate: (users, options) => {
					slugAutoUpdateWrapper(users, options)
				},
				beforeBulkUpdate: (options: UpdateOptions & { attributes: any }) => {
					slugAutoUpdateWrapper(options.attributes, options)
				}
			}
		}
	)

	UserModelCtor.associate = (models) => {
		UserModelCtor.belongsTo(models.File, { as: 'image', foreignKey: 'imageID' })
	}

	return UserModelCtor
}
