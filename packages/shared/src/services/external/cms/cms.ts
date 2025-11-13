import config from 'config'

import { createAxiosInstance } from '../../../utils/axios'

// types
import { IDashboardBannerCmsResponse } from './types/dashboardBannerCmsResponse'

const cmsConfig = config.get('cms')

// #region service definition
/**
 * Cms service
 */
const SERVICE_NAME = 'cms'

const cmsAxios = createAxiosInstance(
	{ service: SERVICE_NAME },
	{
		baseURL: cmsConfig.baseUrl
	}
)

// config
export interface ICmsConfig {
	baseUrl: string
}
// #endregion

// #region get dashboard-banner
const getDashboardBanner = async () => {
	const relativeUrl = '/api/assets/dashboard-banner'

	const response = await cmsAxios.get<IDashboardBannerCmsResponse>(relativeUrl)

	return response.data
}
// #endregion

export default {
	getDashboardBanner
}
