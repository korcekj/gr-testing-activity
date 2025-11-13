import path from 'node:path'
import { isNil, mapValues, omitBy } from 'lodash'

// utils
import { FILE_CATEGORY, IMAGE_RESIZE_SCALE, IMAGE_RESIZE_SCALES } from '../utils/enums'

interface IFileMeta {
	allowResize?: boolean
	allowedMimeTypes?: string[]
	maxSize?: number
	maxFileCount?: number
	addWatermark?: boolean
	apiDocEntityDescription?: string
}

export interface IFileMetadata {
	directory: string
	meta?: IFileMeta
}

export const getFileMetadata = (category: FILE_CATEGORY): IFileMetadata => {
	switch (category) {
		case FILE_CATEGORY.USER_IMAGE:
			return {
				directory: 'users',
				meta: {
					allowResize: true,
					allowedMimeTypes: ['image/png', 'image/jpeg'],
					maxSize: 20 * 1024 * 1024, // 20 MB
					maxFileCount: 500,
					apiDocEntityDescription: 'user image'
				}
			}
		default:
			throw new Error(`Unknown file category: ${category}`)
	}
}

export const buildFileMeta = (fileMeta: IFileMeta | undefined) => {
	if (fileMeta) {
		const meta = mapValues(fileMeta, (value) => JSON.stringify(value))

		const resultMeta = omitBy(meta, (metaValue) => isNil(metaValue))

		return resultMeta
	}

	return null
}

export const addPostfixToFilePath = (fullPath: string, postfix: IMAGE_RESIZE_SCALE | 'raw') => {
	const parsedPath = path.parse(fullPath)

	const formattedPath = path.posix.format({
		...parsedPath,
		base: `${parsedPath.name}-${postfix}${parsedPath.ext}`,
		name: `${parsedPath.name}-${postfix}`
	})

	return formattedPath
}

export const buildResizedImages = (originalFilePath: string) => {
	const resizedImages: { [scale in IMAGE_RESIZE_SCALE]: string } = {
		[IMAGE_RESIZE_SCALE.THUMBNAIL]: '',
		[IMAGE_RESIZE_SCALE.SMALL]: '',
		[IMAGE_RESIZE_SCALE.MEDIUM]: '',
		[IMAGE_RESIZE_SCALE.LARGE]: ''
	}

	IMAGE_RESIZE_SCALES.forEach((scale) => {
		resizedImages[scale] = encodeURI(addPostfixToFilePath(originalFilePath, scale))
	})

	return resizedImages
}

export const buildImageFileResponse = (id: string | number, name: string, filePath: string) => ({
	id: typeof id === 'number' ? `${id}` : id,
	fileName: name,
	original: encodeURI(filePath),
	resizedImages: buildResizedImages(filePath)
})

export const buildBaseFileResponse = (id: string, name: string, filePath: string) => ({
	id,
	fileName: name,
	original: encodeURI(filePath)
})

export const isResizableImage = (mimeType: string) => ['image/jpeg', 'image/png'].includes(mimeType)
