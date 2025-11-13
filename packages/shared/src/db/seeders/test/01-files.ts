// utils
import { FILE_CATEGORY } from '../../../utils/enums'
import { generateFakeUUID } from '../../../utils/helpers/database'

// types
import { Models } from '../../models/index.models'

// false or console.log
const logging = false

const filesData = [
	{
		name: 'photo1.png',
		path: 'user_images/photo1.png',
		size: 1,
		mimeType: 'image/png',
		category: FILE_CATEGORY.USER_IMAGE
	}
]

export async function up({ models }: { models: Models }) {
	try {
		const { File } = models

		const resultFilesData = filesData.map((file, index) => ({
			id: generateFakeUUID(index + 1),
			name: file.name,
			path: file.path,
			size: file.size,
			mimeType: file.mimeType,
			category: file.category
		}))

		await File.bulkCreate(resultFilesData, {
			logging
		})

		return await Promise.resolve()
	} catch (err) {
		return Promise.reject(err)
	}
}

export function down() {
	throw new Error('Not implemented function')
}
