import { HOST, NODE_ENV } from '../packages/shared/src/utils/enums'

declare global {
	namespace NodeJS {
		interface ProcessEnv {
			NODE_ENV: NODE_ENV
			HOST: HOST
			HOSTNAME: string
			BULLMQ_DASHBOARD_SESSION_SECRET: string
			BULLMQ_DASHBOARD_USERNAME: string
			BULLMQ_DASHBOARD_PASSWORD: string
			CMS_BASE_URL: string

			// npm package info
			npm_package_name: string
			npm_package_version: string
		}
	}

	/**
	 * Constructs a type with all (even nested) properties of type (T) set to optional.
	 */
	export type DeepPartial<T> = {
		[P in keyof T]?: T[P] extends Array<infer I> ? Array<DeepPartial<I>> : DeepPartial<T[P]>
	}
}
