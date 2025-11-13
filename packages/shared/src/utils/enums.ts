// #region enums
// #region enums -> environment
export enum ENV {
	development = 'development',
	test = 'test'
}

export enum HOST {
	localServer = 'localServer',
	testServer = 'testServer'
}
// #endregion

// #region enums -> general
export enum ALLOWED_LANGUAGE {
	EN = 'en',
	SK = 'sk',
	CZ = 'cs',
	HU = 'hu',
	RO = 'ro',
	BG = 'bg',
	RU = 'ru'
}
// #endregion

// #region enums -> file
export enum FILE_CATEGORY {
	USER_IMAGE = 'USER_IMAGE',
	LANGUAGE_IMAGE = 'LANGUAGE_IMAGE',
	CMS_BANNER = 'CMS_BANNER'
}

export enum IMAGE_RESIZE_SCALE {
	THUMBNAIL = 'thumbnail',
	SMALL = 'small',
	MEDIUM = 'medium',
	LARGE = 'large'
}
// #endregion

// #region enums -> bullmq
export enum BULLMQ_ENTITY {
	FILE_CLEANUP = 'FILE_CLEANUP'
}
// #endregion
// #endregion

// #region enum-value-arrays
export const ENVS = Object.values(ENV)
export const HOSTS = Object.values(HOST)
export const ALLOWED_LANGUAGES = Object.values(ALLOWED_LANGUAGE)
export const FILE_CATEGORIES = Object.values(FILE_CATEGORY)
export const IMAGE_RESIZE_SCALES = Object.values(IMAGE_RESIZE_SCALE)
export const BULLMQ_ENTITIES = Object.values(BULLMQ_ENTITY)
// #endregion

// #region constants
export const INT_MIN_VALUE = -2147483648
export const INT_MAX_VALUE = 2147483647
// #endregion

// #region data-structures
// #endregion
