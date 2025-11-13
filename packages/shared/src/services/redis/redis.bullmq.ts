import config from 'config'

import { IRedisInstanceConfig, RedisConnection } from './redis'

import { BULLMQ_ENTITIES } from '../../utils/enums'

const redisConfig = config.get('redis')

/**
 * Singleton Design Pattern
 */
class BullMQRedisConnection extends RedisConnection {
	static #instance: BullMQRedisConnection

	// Static Class Blocks
	static {
		if (!this.#instance) {
			const instanceConfig = redisConfig.bullMQ

			this.#instance = new BullMQRedisConnection(instanceConfig)
		}
	}

	private constructor(pConfig: IRedisInstanceConfig) {
		super(pConfig, 'bullMQ')

		// NOTE: increase max listeners count (per event) for bullmq redis instance, since it is used by bullmq queues, which creates listeners when creating them
		//	- it creates 2 "error" listeners (1 temporary, 1 constant), 1 "ready" listener (temporary) and 1 "end" listener (temporary)
		//	- temporary listeners are automatically removed after queue is successfully initialized
		//	- for example if we create 4 queues, 8 error listeners, 4 ready listeners and 4 end listeners will be created. After successful init of queues, only 4 error listeners will stay (1 for every queue)
		//	- more info -> https://github.com/OptimalBits/bull/issues/1494#issue-502934110
		this.redis.setMaxListeners(BULLMQ_ENTITIES.length * 4)
	}

	public static get instance() {
		return this.#instance
	}
}

const { redis: bullMQRedis } = BullMQRedisConnection.instance

// eslint-disable-next-line import/prefer-default-export
export { bullMQRedis }
