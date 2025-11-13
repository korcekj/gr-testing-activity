import Joi from 'joi'

// utils
import { INT_MAX_VALUE, INT_MIN_VALUE } from './enums'

/**
 * Joi schema for email
 */
// eslint-disable-next-line import/prefer-default-export
export const emailSchema = Joi.string().email({ allowUnicode: false }).lowercase().max(255).trim()

/**
 * Joi schema to validate signed integer (<-2147483648, 2147483647>)
 */
export const signedIntegerSchema = Joi.number().integer().min(INT_MIN_VALUE).max(INT_MAX_VALUE)
