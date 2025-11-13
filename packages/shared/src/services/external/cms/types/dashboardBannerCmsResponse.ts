interface IDataItem {
	id: number
	title: string
	image: {
		id: number
		name: string
		url: string
		altText: string | null
	}
}

export interface IDashboardBannerCmsResponse {
	data: IDataItem
}
