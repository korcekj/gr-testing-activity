import { DataTypes, Sequelize, Model, UpdateOptions } from 'sequelize'

// utils
import { slugAutoUpdateWrapper } from '../../../utils/helpers/database'
import { FILE_CATEGORIES, FILE_CATEGORY } from '../../../utils/enums'

import { UserModel } from './user'

export interface FileModel extends Model {
	id: string
	name: string
	nameSlug: string
	path: string
	pathSlug: string
	size: number | null
	mimeType: string
	category: FILE_CATEGORY
	// foreign keys
	imageUsers: UserModel[]
	// metadata
	createdAt: string
	updatedAt: string
	deletedAt: string | null
}

export default (sequelize: Sequelize, modelName: string) => {
	const FileModelCtor = sequelize.define<FileModel>(
		modelName,
		{
			id: {
				type: DataTypes.UUID,
				defaultValue: DataTypes.UUIDV4,
				allowNull: false,
				primaryKey: true
			},
			name: {
				type: DataTypes.TEXT,
				allowNull: false
			},
			nameSlug: {
				type: DataTypes.TEXT,
				allowNull: false
			},
			path: {
				type: DataTypes.TEXT,
				allowNull: false
			},
			pathSlug: {
				type: DataTypes.TEXT,
				allowNull: false
			},
			size: {
				type: DataTypes.INTEGER,
				allowNull: true
			},
			mimeType: {
				type: DataTypes.TEXT,
				allowNull: false
			},
			category: {
				type: DataTypes.ENUM(...FILE_CATEGORIES),
				allowNull: false
			}
		},
		{
			paranoid: true,
			timestamps: true,
			tableName: 'files',
			hooks: {
				beforeValidate: (file, options) => {
					slugAutoUpdateWrapper(file, options)
				},
				beforeCreate: (file, options) => {
					slugAutoUpdateWrapper(file, options)
				},
				beforeUpdate: (file, options) => {
					slugAutoUpdateWrapper(file, options)
				},
				beforeBulkCreate: (files, options) => {
					slugAutoUpdateWrapper(files, options)
				},
				beforeBulkUpdate: (options: UpdateOptions & { attributes: any }) => {
					slugAutoUpdateWrapper(options.attributes, options)
				}
			}
		}
	)

	FileModelCtor.associate = (models) => {
		FileModelCtor.hasMany(models.User, { as: 'imageUsers', foreignKey: 'imageID' })
	}

	return FileModelCtor
}
