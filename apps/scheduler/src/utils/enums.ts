// utils
import { BULLMQ_ENTITY } from '../../../../packages/shared/src/utils/enums'

// #region enums
// #region enums -> bullmq
export const CRON_BULLMQ_ENTITY = {
	[BULLMQ_ENTITY.FILE_CLEANUP]: BULLMQ_ENTITY.FILE_CLEANUP as const
}
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type CRON_BULLMQ_ENTITY = (typeof CRON_BULLMQ_ENTITY)[keyof typeof CRON_BULLMQ_ENTITY]
// #endregion
// #endregion

// #region enum-value-arrays
export const CRON_BULLMQ_ENTITIES = Object.values(CRON_BULLMQ_ENTITY)
// #endregion

// #region constants
// #endregion
