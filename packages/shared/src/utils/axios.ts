import { randomUUID } from 'node:crypto'
import axios, { AxiosResponse, CreateAxiosDefaults, InternalAxiosRequestConfig, isAxiosError } from 'axios'
import config from 'config'

import { axiosLogger } from './logger'

const serverConfig = config.get('server')

interface IAxiosMetadata {
	service?: string
	axiosRequestID?: string
}

type IServiceType = 'cms'

const getAxiosMetadata = (requestConfig: InternalAxiosRequestConfig | undefined) => {
	// in response, metadata is required (for logging purposes)
	if (!requestConfig || !('metadata' in requestConfig) || !requestConfig.metadata) {
		throw new Error('unknown axios metadata')
	}

	return requestConfig.metadata as IAxiosMetadata
}

const getAxiosService = (metadata: IAxiosMetadata): IServiceType => {
	// service is required (for logging purposes)
	if (!metadata.service) {
		throw new Error('unknown axios service')
	}

	return metadata.service as IServiceType
}

const getAxiosRequestID = (metadata: IAxiosMetadata) => {
	// axiosRequestID is required (for logging purposes)
	if (!metadata.axiosRequestID) {
		throw new Error('unknown axios requestID')
	}

	return metadata.axiosRequestID
}

const buildRequestLogData = (requestConfig: InternalAxiosRequestConfig | undefined) => {
	return {
		method: requestConfig?.method,
		url: requestConfig?.url,
		headers: requestConfig?.headers,
		data: requestConfig?.data,
		params: requestConfig?.params
	}
}

const buildResponseLogData = (response: AxiosResponse) => {
	return {
		status: response.status,
		statusText: response.statusText,
		headers: response.headers,
		data: response.data
	}
}

const successRequestInterceptor = (requestConfig: InternalAxiosRequestConfig) => {
	const axiosRequestID = randomUUID()

	const metadata = getAxiosMetadata(requestConfig)
	const service = getAxiosService(metadata)

	const requestResult = buildRequestLogData(requestConfig)

	axiosLogger.info({ axiosRequestID, service, request: requestResult })

	return {
		...requestConfig,
		// TODO: type-check hadze chybu - opravit
		// eslint-disable-next-line @typescript-eslint/ban-ts-comment
		// @ts-ignore
		signal: AbortSignal.timeout(serverConfig.externalServicesTimeout),
		metadata: {
			...metadata,
			axiosRequestID
		}
	}
}

const errorRequestInterceptor = (error: any) => {
	const axiosRequestID = randomUUID()

	let service: IServiceType | 'unknown' = 'unknown'
	let requestConfig: InternalAxiosRequestConfig<any> | undefined
	if (isAxiosError(error)) {
		;({ config: requestConfig } = error)

		const metadata = getAxiosMetadata(requestConfig)
		service = getAxiosService(metadata)
	}

	const requestResult = buildRequestLogData(requestConfig)

	const errorResult = {
		code: error.code,
		message: error.message,
		stack: error.stack
	}

	axiosLogger.error({ axiosRequestID, service, request: requestResult, error: errorResult })

	return Promise.reject(error)
}

const successResponseInterceptor = (response: AxiosResponse) => {
	const { config: requestConfig } = response

	const metadata = getAxiosMetadata(requestConfig)
	const service = getAxiosService(metadata)
	const axiosRequestID = getAxiosRequestID(metadata)

	const responseResult = buildResponseLogData(response)

	axiosLogger.info({ axiosRequestID, service, response: responseResult })

	return response
}

const errorResponseInterceptor = (error: any) => {
	let service: IServiceType | 'unknown' = 'unknown'
	let axiosRequestID: string | null = null
	let responseResult: ReturnType<typeof buildResponseLogData> | undefined

	if (axios.isAxiosError(error)) {
		const { response, config: requestConfig } = error

		const metadata = getAxiosMetadata(requestConfig)
		service = getAxiosService(metadata)
		axiosRequestID = getAxiosRequestID(metadata)

		if (response) {
			responseResult = buildResponseLogData(response)
		}
	}

	const errorResult = {
		code: error.code,
		message: error.message,
		stack: error.stack
	}

	axiosLogger.error({ axiosRequestID, service, response: responseResult, error: errorResult })

	return Promise.reject(error)
}

// eslint-disable-next-line import/prefer-default-export
export const createAxiosInstance = (
	metadata: {
		service: IServiceType
	},
	axiosConfig?: CreateAxiosDefaults
) => {
	const basicAxiosConfig = {
		...axios.defaults,
		metadata,
		...(axiosConfig ?? {})
	}

	const axiosInstance = axios.create(basicAxiosConfig)

	axiosInstance.interceptors.request.use(successRequestInterceptor, errorRequestInterceptor)
	axiosInstance.interceptors.response.use(successResponseInterceptor, errorResponseInterceptor)

	return axiosInstance
}

axios.interceptors.request.use(
	() => {
		throw new Error('Using global axios is forbidden. Use external services instead.')
	},
	() => {
		throw new Error('Using global axios is forbidden. Use external services instead.')
	}
)
