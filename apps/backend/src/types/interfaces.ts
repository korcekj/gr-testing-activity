import { MESSAGE_TYPE } from '../utils/enums'

export interface IResponseMessage {
	type: MESSAGE_TYPE
	message: string
}

export interface IRawOrder {
	order: string
	attributes: string[]
}

export type IRawOrderReplacements = Record<string, unknown>

export interface IRawOrderWithReplacements extends IRawOrder {
	replacements: IRawOrderReplacements
}
