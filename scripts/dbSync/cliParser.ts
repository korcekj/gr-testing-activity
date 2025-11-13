import 'colors'
import { difference, every, forEach, includes } from 'lodash'

import { dbSync } from './dbSync'

// eslint-disable-next-line import/prefer-default-export
export const parseCli = () => {
	try {
		const [, , ...rawSteps] = process.argv

		const migrateBeforeAllowedRawSteps = ['--migrate:before:deps', '--migrate:before:all']
		const syncAllowedRawSteps = ['--sync', '--sync:force']
		const migrateAfterAllowedRawSteps = ['--migrate:after:deps', '--migrate:after:all']
		const allowedRawSteps = [...migrateBeforeAllowedRawSteps, ...syncAllowedRawSteps, ...migrateAfterAllowedRawSteps, '--seed:prod', '--seed:test', '--disable-logging']

		const unknownRawSteps = difference(rawSteps, allowedRawSteps)
		if (unknownRawSteps.length > 0) {
			throw new Error(`Unknown db sync steps [${unknownRawSteps.join(', ')}]`)
		}

		const hasConflictedMigrateBeforeRawSteps = every(migrateBeforeAllowedRawSteps, (migrateBeforeAllowedRawStep) => includes(rawSteps, migrateBeforeAllowedRawStep))
		if (hasConflictedMigrateBeforeRawSteps) {
			throw new Error(`Only one of "migrate:before" steps can be selected`)
		}

		const hasConflictedSyncRawSteps = every(syncAllowedRawSteps, (syncAllowedRawStep) => includes(rawSteps, syncAllowedRawStep))
		if (hasConflictedSyncRawSteps) {
			throw new Error(`Only one of "sync" steps can be selected`)
		}

		const hasConflictedMigrateAfterRawSteps = every(migrateAfterAllowedRawSteps, (migrateAfterAllowedRawStep) => includes(rawSteps, migrateAfterAllowedRawStep))
		if (hasConflictedMigrateAfterRawSteps) {
			throw new Error(`Only one of "migrate:after" steps can be selected`)
		}

		const steps: Parameters<typeof dbSync>['0'] = {
			'migrate:before': false,
			sync: false,
			'migrate:after': false,
			'seed:prod': false,
			'seed:test': false
		}

		let logging = true

		forEach(rawSteps, (rawStep) => {
			switch (rawStep) {
				case '--migrate:before:deps':
					steps['migrate:before'] = 'deps'
					break
				case '--migrate:before:all':
					steps['migrate:before'] = 'all'
					break
				case '--sync':
					steps.sync = true
					break
				case '--sync:force':
					steps.sync = 'force'
					break
				case '--migrate:after:deps':
					steps['migrate:after'] = 'deps'
					break
				case '--migrate:after:all':
					steps['migrate:after'] = 'all'
					break
				case '--seed:prod':
					steps['seed:prod'] = true
					break
				case '--seed:test':
					steps['seed:test'] = true
					break
				case '--disable-logging':
					logging = false
					break
				default:
					throw new Error(`Unknown db sync steps [${rawStep}]`)
			}
		})

		return { steps, logging }
	} catch (err) {
		const newErr = err
		newErr.message = `Unable to parse cli options: ${err}`

		throw newErr
	}
}
