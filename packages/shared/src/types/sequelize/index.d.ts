// eslint-disable-next-line max-classes-per-file
import { Sequelize as OriginalSequelize } from 'sequelize/types/sequelize'
import { QueryInterface as OriginalQueryInterface } from 'sequelize/types/dialects/abstract/query-interface'
import { Transaction as OriginalTransaction } from 'sequelize/types/transaction'
import { GetConnectionOptions, ConnectionManager as OriginalConnectionManager } from 'sequelize/types/dialects/abstract/connection-manager'
import {
	Options as OriginalOptions,
	Model as OriginalModel,
	FindOptions as OriginalFindOptions,
	ModelCtor as OriginalModelCtor,
	ModelAttributes,
	ModelOptions,
	Attributes
} from 'sequelize/types/model'
import pg from 'pg'

import { Models } from '../../db/models/index.models'

declare module 'sequelize' {
	export interface Options extends OriginalOptions {
		/**
		 * A flag that defines if the default timezone is used to convert dates from the database
		 * @default false
		 */
		keepDefaultTimezone?: boolean
	}

	export interface FindOptions extends OriginalFindOptions {
		includeIgnoreAttributes?: boolean
	}

	interface IModels extends Models {}

	export class Sequelize extends OriginalSequelize {
		// NOTE: redeclare getQueryInterface function to ours with overridden queryInterface return type, since it it not done automatically
		public getQueryInterface(): QueryInterface

		public define<M extends OriginalModel, TAttributes = Attributes<M>>(
			modelName: string,
			attributes: ModelAttributes<M, TAttributes>,
			options?: ModelOptions<M>
		): OriginalModelCtor<M> & {
			associate?: (models: IModels) => void
		}

		public readonly connectionManager: ConnectionManager

		public transaction<T>(options: TransactionOptions, autoCallback: (t: Transaction) => PromiseLike<T>): Promise<T>
		public transaction<T>(autoCallback: (t: Transaction) => PromiseLike<T>): Promise<T>
		public transaction(options?: TransactionOptions): Promise<Transaction>
	}

	export class QueryInterface extends OriginalQueryInterface {
		// NOTE: redeclare sequelize property to ours overridden sequelize type, since it it not done automatically
		public sequelize: Sequelize
	}

	export type Connection = pg.Client

	export class Transaction extends OriginalTransaction {
		connection: Connection
	}

	export interface ConnectionManager extends OriginalConnectionManager {
		/**
		 * Get connection from pool. It sets database version if it's not already set.
		 * Call pool.acquire to get a connection.
		 */
		getConnection(opts: GetConnectionOptions): Promise<Connection>
	}
}
