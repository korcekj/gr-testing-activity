import 'colors'

import { dbSync } from './dbSync'
import { parseCli } from './cliParser'

export default (async () => {
	try {
		const { steps, logging } = parseCli()

		try {
			await dbSync(steps, logging)
		} catch (_err) {
			// NOTE: do not log error, since dbSync logs error by itself

			process.exit(1)
		}

		process.exit(0)
	} catch (err) {
		// eslint-disable-next-line no-console
		console.log(`${err}`.red)
		process.exit(1)
	}
})()
