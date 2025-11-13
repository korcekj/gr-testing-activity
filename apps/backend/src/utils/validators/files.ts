import { compact, flatten, keyBy, uniq } from 'lodash'
import { Op } from 'sequelize'

// connections
import { appModels } from '../../../../../packages/shared/src/services/db/db.app'

// utils
import { FILE_CATEGORY } from '../../../../../packages/shared/src/utils/enums'

export enum VALIDATE_FILES_ERROR {
	FILE_NOT_FOUND = 'FILE_NOT_FOUND',
	WRONG_CATEGORY = 'WRONG_CATEGORY'
}

/**
 * Validates files (if they exist and if they can be used for provided FILE_CATEGORY)
 * @param {{ fileIDs: (string | null | undefined)[] | null | undefined; fileCategory: FILE_CATEGORY }[]} fileItems
 * @returns {Promise<{ error: null; files: { id: string; path: string }[] } | { error: VALIDATE_FILES_ERROR }>}
 */
export const validateFiles = async (fileItems: { fileIDs: (string | null | undefined)[] | null | undefined; fileCategory: FILE_CATEGORY }[]) => {
	const { File } = appModels

	const uniqFileIDs = uniq(compact(flatten(fileItems.map((fileItem) => fileItem?.fileIDs ?? []))))

	const files = await File.findAll({
		attributes: ['id', 'category', 'path'],
		where: {
			id: { [Op.in]: uniqFileIDs }
		}
	})

	// check if files exist
	if (uniqFileIDs.length !== files.length) {
		return {
			error: VALIDATE_FILES_ERROR.FILE_NOT_FOUND
		}
	}

	// check if files are from requested categories
	const keyedFiles = keyBy(files, 'id')

	const containsWrongFileCategory = fileItems.some((fileItem) => {
		const hasWrongFileCategory = (fileItem.fileIDs ?? []).some((fileID) => fileID && keyedFiles[fileID].category !== fileItem.fileCategory)

		return hasWrongFileCategory
	})
	if (containsWrongFileCategory) {
		return {
			error: VALIDATE_FILES_ERROR.WRONG_CATEGORY
		}
	}

	return {
		error: null,
		files: files.map((file) => ({
			id: file.id,
			path: file.path
		}))
	}
}

/**
 * Gets translated error
 * @param {VALIDATE_FILES_ERROR} error
 * @returns {{ code: number, message: string }}
 */
export const buildValidateFilesError = (error: VALIDATE_FILES_ERROR) => {
	if (error === VALIDATE_FILES_ERROR.FILE_NOT_FOUND) {
		return { code: 404, message: 'error:File not found' }
	}
	if (error === VALIDATE_FILES_ERROR.WRONG_CATEGORY) {
		return { code: 409, message: 'error:It is not possible to use a file with a different category' }
	}

	return { code: 500, message: `unknown validateFiles error - ${error}` }
}
