import { Job } from 'bullmq'

/**
 * Class providing updating progress of BullMQ Job
 * @class ProgressProcessor
 * @param {Job} job BullMQ job instance
 * @param {number} actualProgress Actual progress value
 */
export default class ProgressProcessor {
	public job: Job
	public actualProgress = 0

	/**
	 * Constructor return instance of ProgressProcessor with public function updateProgress
	 * @param {Job} job BullMQ job instance
	 */
	constructor(job: Job) {
		this.job = job
	}

	/**
	 * @param {number} progress New value which is added to actual progress
	 */
	private async propagateProgress(progress: number) {
		const newRoundedOverallProgress = Math.min(Math.round(progress), 100)
		if (this.actualProgress !== newRoundedOverallProgress) {
			await this.job.updateProgress(newRoundedOverallProgress)
			this.actualProgress = newRoundedOverallProgress
			return true
		}

		return false
	}

	/**
	 * Function to propagate new progress to bullMQ job. Progress is propagated from 0 to 100
	 * with defined granulation
	 * @param {number} progress New value which is added to actual progress
	 */
	async updateProgress(progress: number) {
		let propagated = false

		if (progress > 100 || progress < 0) {
			return {
				propagated,
				jobName: this.job.name,
				queueName: this.job.queueName
			}
		}

		propagated = await this.propagateProgress(progress)

		return {
			propagated,
			jobName: this.job.name,
			queueName: this.job.queueName
		}
	}
}
