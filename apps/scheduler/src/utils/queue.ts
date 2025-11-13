import { DefaultJobOptions } from 'bullmq'
import config from 'config'

const bullMQConfig = config.get('bullMQ')

// eslint-disable-next-line import/prefer-default-export
export const buildQueueDefaultJobOptions = () => {
	const defaultJobOptions: DefaultJobOptions = {
		removeOnComplete: {
			age: bullMQConfig.queues.default.removeOnCompleteAge,
			count: bullMQConfig.queues.default.removeOnCompleteMaxCount
		},
		removeOnFail: {
			age: bullMQConfig.queues.default.removeOnFailAge,
			count: bullMQConfig.queues.default.removeOnFailMaxCount
		}
	}

	return defaultJobOptions
}
