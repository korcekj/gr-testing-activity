import { Job } from 'bullmq'

export default class ProgressProcessor {
	public propagated: any
	// eslint-disable-next-line @typescript-eslint/no-unused-vars,  @typescript-eslint/no-useless-constructor, @typescript-eslint/no-empty-function
	constructor(_job: Job, _granularity = 1) {}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	updateProgress(_progress: number) {
		this.propagated = 1
		return true
	}
}
