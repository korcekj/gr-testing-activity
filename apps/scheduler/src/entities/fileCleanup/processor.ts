import { Job } from 'bullmq'
import { QueryTypes } from 'sequelize'
import dayjs from 'dayjs'

// connections
import { appSequelize } from '../../../../../packages/shared/src/services/db/db.app'

// utils
import { ProcessorContext } from '../../utils/jobProcessor'
import ProgressProcessor from '../../utils/progressProcessor'
import { buildBullmqError } from '../../utils/logger'
import { generateFakeUUID, uglifyRawSqlQuery } from '../../../../../packages/shared/src/utils/helpers/database'

// #region markFilesForDeletion
interface IMarkFilesForDeletionResult {
	unusedFilesCount: number
}

const markFilesForDeletion = async () => {
	// get all associations where file is a foreign key
	const rawAssociations = await appSequelize.query<{
		constraint_name: string
		table_name: string
		table_schema: string
		column_name: string
	}>(
		uglifyRawSqlQuery(/* SQL */ `
			SELECT DISTINCT
				"pg_constraint"."conname" AS "constraint_name",
				"kcu"."table_schema",
				"kcu"."table_name",
				"kcu"."column_name"
			FROM "pg_constraint"
			-- join for getting schema name
			INNER JOIN "pg_namespace" ON "pg_namespace"."oid" = "pg_constraint"."connamespace"
			-- join for getting column name
			INNER JOIN "information_schema"."key_column_usage" AS "kcu" ON "pg_constraint"."conname" = "kcu"."constraint_name"
				AND ( "pg_namespace"."nspname" = "kcu"."table_schema" )
			WHERE (
				-- only foreign keys ('f' for foreign key, 'p' for primary key, 'u' for unique, 'c' for check, 'x' for exclusion)
				"pg_constraint"."contype" = 'f'
				-- only foreign keys which are referencing files table
				AND pg_get_constraintdef( "pg_constraint"."oid" ) LIKE '%REFERENCES files(%'
				-- exclude partitions of partitioned table
				AND "pg_constraint"."conrelid"::regclass NOT IN ( 'salon_data_true', 'salon_data_false' )
			)
		`),
		{
			type: QueryTypes.SELECT
		}
	)

	// check if files table has associations
	const associatedTablesDescribeData = await Promise.all(
		rawAssociations.map((rawAssociation) => appSequelize.getQueryInterface().describeTable({ schema: rawAssociation.table_schema, tableName: rawAssociation.table_name }))
	)

	const associations = rawAssociations.map((rawAssociation, index) => ({
		table: rawAssociation.table_name as string,
		as: rawAssociation.constraint_name as string,
		fileColumn: rawAssociation.column_name as string,
		schema: rawAssociation.table_schema as string,
		hasDeletedAt: !!associatedTablesDescribeData[index].deletedAt
	}))
	if (associations.length === 0) {
		throw new Error('Files table does not contain any associations')
	}

	// get files which are unused (does not have any association)
	const unusedFilesResult = await appSequelize.query(
		uglifyRawSqlQuery(/* SQL */ `
			UPDATE "files" AS "file"
			SET
				"deletedAt" = now()
			FROM (
				SELECT
					"file"."id"
				FROM "files" AS "file"
				WHERE (
					"file"."deletedAt" IS NULL
					AND ${associations
						.map(
							(association) => /* SQL */ `NOT exists(
								SELECT
									1
								FROM "${association.schema}"."${association.table}" AS "${association.as}"
								WHERE (
									"${association.as}"."${association.fileColumn}" = "file"."id"
								)
							)`
						)
						.join(' AND ')}
					AND "file"."isSystemFile" IS FALSE
				)
			)  AS "unusedFile"
			WHERE (
				"file"."id" = "unusedFile"."id"
			)
		`),
		{
			type: QueryTypes.BULKUPDATE
		}
	)

	const result: IMarkFilesForDeletionResult = {
		unusedFilesCount: unusedFilesResult
	}

	return result
}
// #endregion

// #region removeFiles
interface IRemoveFilesChunkResult {
	error: Error | null
	lastProcessedID: string | null
}

interface IRemoveFilesResult {
	totalRemoveFilesCount: number
	chunkResults: IRemoveFilesChunkResult[]
}
// #endregion

export type IJobDataType = Record<string, never>
export type IJobReturnType = {
	unusedFilesCount: number
	removedFilesCount: number
}

export default (job: Job<IJobDataType, IJobReturnType>, { entity, logger }: ProcessorContext) => {
	// #region removeFiles
	const handleRemoveFilesChunkError = (err: Error, newLastProcessedID: string | null) => {
		logger.error(buildBullmqError(err, { entity, jobID: job.id! }))

		const chunkResult: IRemoveFilesChunkResult = {
			error: err,
			lastProcessedID: newLastProcessedID
		}

		return chunkResult
	}

	const processRemoveFilesChunk = async (lastProcessedID: string, limit: number): Promise<IRemoveFilesChunkResult> => {
		let newLastProcessedID: string | null = null

		try {
			// get all files which should be deleted at current date (they were deleted before 30 days from today)
			const deleteFiles = await appSequelize.query<{
				id: string
				path: string
			}>(
				uglifyRawSqlQuery(/* SQL */ `
					SELECT
						"file"."id",
						"file"."path"
					FROM "files" AS "file"
					WHERE (
						"file"."deletedAt" <= :todayMinus30Days
						AND "file"."id" >= :lastProcessedID
					)
					ORDER BY "file"."id" ASC
					LIMIT ${limit}
				`),
				{
					type: QueryTypes.SELECT,
					replacements: {
						todayMinus30Days: dayjs().subtract(30, 'days').toISOString(),
						lastProcessedID
					}
				}
			)

			newLastProcessedID = deleteFiles[deleteFiles.length - 1].id

			if (deleteFiles.length > 0) {
				// remove files (main) which are marked for delete at current date and were removed in aws (db)
				const dbDeleteFilePaths = deleteFiles.map((deleteFile) => deleteFile.path)

				await appSequelize.query(
					uglifyRawSqlQuery(/* SQL */ `
						DELETE
						FROM "files" AS "file"
						WHERE (
							"file"."path" IN ( :dbDeleteFilePaths )
						)
					`),
					{
						type: QueryTypes.BULKDELETE,
						replacements: {
							dbDeleteFilePaths
						}
					}
				)
			}

			return {
				error: null,
				lastProcessedID: newLastProcessedID
			}
		} catch (err) {
			return handleRemoveFilesChunkError(err, newLastProcessedID)
		}
	}

	const removeFiles = async () => {
		const result: IRemoveFilesResult = {
			totalRemoveFilesCount: 0,
			chunkResults: []
		}

		const limit = 1000

		// get count all files which should be deleted at current date (they were deleted before 30 days from today)
		const removeFilesCountResult = await appSequelize.query<{ count: number }>(
			uglifyRawSqlQuery(/* SQL */ `
				SELECT
					count( * ) AS "count"
				FROM "files" AS "file"
				WHERE (
					"file"."deletedAt" <= :todayMinus30Days
				)
			`),
			{
				type: QueryTypes.SELECT,
				replacements: {
					todayMinus30Days: dayjs().subtract(30, 'days').toISOString()
				}
			}
		)

		result.totalRemoveFilesCount = removeFilesCountResult[0].count ?? 0

		const chunkCount = Math.ceil(result.totalRemoveFilesCount / limit)
		const pages = Array.from(Array(chunkCount)).map((_value, index) => index + 1)

		/**
		 * set starting point for cursor ("ASC order" and ">= comparison" on primary key column),
		 * which is used to paginate through all files which should be deleted.
		 * it can be used like this, since we delete records from table (and lastProcessedID is not present in next iteration)
		 */
		let lastProcessedID: string | null = generateFakeUUID(1)

		await pages.reduce((promise) => {
			return promise.then(async () => {
				if (!lastProcessedID) {
					throw new Error('cursor (lastProcessedID) is not set')
				}

				const processRemoveFilesChunkResult = await processRemoveFilesChunk(lastProcessedID, limit)

				result.chunkResults.push(processRemoveFilesChunkResult)

				lastProcessedID = processRemoveFilesChunkResult.lastProcessedID
			})
		}, Promise.resolve())

		return result
	}
	// #endregion

	const init = async () => {
		try {
			const Progress = new ProgressProcessor(job)
			logger.info(`Start processing job => ${job.id}`)

			const result: IJobReturnType = {
				unusedFilesCount: 0,
				removedFilesCount: 0
			}

			// NOTE: mark for deletion files which are not used (they do not have any association)
			const markFilesForDeletionResult = await markFilesForDeletion()
			result.unusedFilesCount = markFilesForDeletionResult.unusedFilesCount

			// NOTE: delete (from db) files which were mark for deletion 30 days ago
			const removeFilesResult = await removeFiles()
			result.removedFilesCount = removeFilesResult.totalRemoveFilesCount

			await Progress.updateProgress(100)
			logger.info(`Job ${job.id} has finished`)

			return result
		} catch (error) {
			return Promise.reject(error)
		}
	}

	return init()
}
