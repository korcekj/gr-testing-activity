// utils
import { generateFakeUUID } from '../../../utils/helpers/database'

// types
import { Models } from '../../models/index.models'

// false or console.log
const logging = false

const usersData = [
	{
		email: 'test.user@goodrequest.com',
		firstName: 'Test',
		lastUser: 'User',
		phone: '906047188',
		phonePrefixCountryCode: 'SK',
		imageID: generateFakeUUID(1)
	}
]

export async function up({ models }: { models: Models }) {
	try {
		const { User } = models

		const resultUsersData = usersData.map((user, index) => {
			return {
				id: generateFakeUUID(index + 1),
				email: user.email,
				firstName: user.firstName,
				lastName: user.lastUser,
				phone: user.phone,
				phonePrefixCountryCode: user.phonePrefixCountryCode,
				imageID: user.imageID
			}
		})

		await User.bulkCreate(resultUsersData, {
			logging
		})

		return await Promise.resolve()
	} catch (err) {
		return Promise.reject(err)
	}
}

export function down() {
	throw new Error('Not implemented function')
}
