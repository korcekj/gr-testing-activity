// eslint-disable-next-line max-classes-per-file
import Redis, { RedisOptions } from 'ioredis'
import config from 'config'

// utils
import { ENV } from '../../utils/enums'

const serverConfig = config.get('server')

export interface IRedisInstanceConfig {
	url: string
	options: RedisOptions
}

export interface IRedisConfig {
	bullMQ: IRedisInstanceConfig
}

export class ExtendedRedis extends Redis {
	/**
	 * Custom implementation of HSET and HEXPIRE executed in transaction
	 *
	 * @param {string} key hash table key
	 * @param {string} field hash table field
	 * @param {string} value hash table flied value
	 * @param {number} expiration expiration time in seconds
	 * @returns {Promises<unknown[] | undefined>}
	 */
	public async hsetex(key: string, field: string, value: string, expiration: number) {
		const results = await this.multi().hset(key, field, value).call('HEXPIRE', key, `${expiration}`, 'NX', 'FIELDS', '1', field).exec()

		return results?.map(([err, values]) => {
			if (err) {
				throw err
			}
			return values
		})
	}

	/**
	 * Implementation of HTTL (since it is missing in ioredis)
	 *
	 * @param {string} key hash table
	 * @param {string[]} fields has table fields
	 * @returns {Promise<number[]>}
	 */
	public async httl(key: string, ...fields: string[]) {
		const result = (await this.call('HTTL', key, 'FIELDS', `${fields.length}`, ...fields)) as Promise<number[]>

		return result
	}
}

export abstract class RedisConnection {
	public redis: ExtendedRedis

	constructor(pConfig: IRedisInstanceConfig, pType: 'bullMQ' | 'cache' | 'rateLimiter') {
		this.redis = new ExtendedRedis(pConfig.url, {
			...pConfig.options,
			connectionName: `${pType}-${serverConfig.hostname}`
		})

		this.redis.on('connect', () => {
			if (serverConfig.env !== ENV.test) {
				// eslint-disable-next-line no-console
				console.log(`[${new Date().toISOString()}] Redis (${pType}) connection has been established successfully`.green)
			}
		})
		this.redis.on('reconnecting', () => {
			// eslint-disable-next-line no-console
			console.log(`[${new Date().toISOString()}] Redis (${pType}) reconnecting`.yellow)
		})
		this.redis.on('error', (err) => {
			// eslint-disable-next-line no-console
			console.log(`[${new Date().toISOString()}] Redis (${pType}) error: ${err}`.red)
		})
	}
}
