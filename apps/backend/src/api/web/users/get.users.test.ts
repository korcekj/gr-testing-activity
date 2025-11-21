// THIS FILE IS MANUALLY CREATED

import { expect } from 'chai'
import request from 'supertest'

// app
import app from '../../../app'

// connections
import { appModels } from '../../../../../../packages/shared/src/services/db/db.app'

// schemas
import { responseSchema } from './get.users'

// utils
import { MAX_ARRAY_ITEMS } from '../../../utils/enums'
import { generateFakeUUID } from '../../../../../../packages/shared/src/utils/helpers/database'

// types
import { UserModel } from '../../../../../../packages/shared/src/db/models/public/user'

// Future-proof endpoint builder - can be extended with parameters (e.g., userID)
// Example: const endpoint = (userID: string) => `/api/web/users/${userID}`
const endpoint = () => '/api/web/users'

describe(`GET ${endpoint()}`, () => {
	let testUsers: UserModel[] = []

	before(async () => {
		const { User } = appModels

		testUsers = await User.bulkCreate([
			{
				id: generateFakeUUID(100),
				email: 'john.doe@example.com',
				firstName: 'John',
				lastName: 'Doe',
				phone: '421912345678',
				phonePrefixCountryCode: 'SK'
			},
			{
				id: generateFakeUUID(101),
				email: 'alice.johnson@example.com',
				firstName: 'Alice',
				lastName: 'Johnson',
				phone: null,
				phonePrefixCountryCode: null
			}
		])
	})

	after(async () => {
		const { User } = appModels
		await User.destroy({ where: { id: testUsers.map((u) => u.id) } })
	})

	describe('Validation Errors', () => {
		it('should return 400 when userIDs contains invalid UUID', async () => {
			const response = await request(app).get(endpoint()).query({ userIDs: 'not-a-uuid' })

			expect(response.status).to.equal(400)
			expect(response.body).to.have.property('messages')
		})

		it('should return 400 when userIDs array exceeds maximum items', async () => {
			const tooManyIDs = Array.from({ length: MAX_ARRAY_ITEMS + 1 }, (_, index) => generateFakeUUID(200 + index))

			const response = await request(app).get(endpoint()).query({ userIDs: tooManyIDs })

			expect(response.status).to.equal(400)
			expect(response.body).to.have.property('messages')
		})

		it('should return 400 when limit is invalid', async () => {
			const response = await request(app).get(endpoint()).query({ limit: 0 })

			expect(response.status).to.equal(400)
			expect(response.body).to.have.property('messages')
		})

		it('should return 400 when page is invalid', async () => {
			const response = await request(app).get(endpoint()).query({ page: 0 })

			expect(response.status).to.equal(400)
			expect(response.body).to.have.property('messages')
		})

		it('should return 400 when order contains invalid column', async () => {
			const response = await request(app).get(endpoint()).query({ order: 'invalidColumn:asc' })

			expect(response.status).to.equal(400)
			expect(response.body).to.have.property('messages')
		})

		it('should return 400 when order contains invalid direction', async () => {
			const response = await request(app).get(endpoint()).query({ order: 'email:invalid' })

			expect(response.status).to.equal(400)
			expect(response.body).to.have.property('messages')
		})
	})

	describe('Empty Results', () => {
		it('should return empty array when searching for non-existent user', async () => {
			const response = await request(app).get(endpoint()).query({ search: 'nonexistentuser123456789' })

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array').with.length(0)
		})

		it('should return empty array when filtering by non-existent userIDs', async () => {
			const nonExistentID = generateFakeUUID(9999)

			const response = await request(app)
				.get(endpoint())
				.query({ userIDs: [nonExistentID] })

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array').with.length(0)
		})
	})

	describe('Successful Requests', () => {
		it('should return users list with default pagination', async () => {
			const response = await request(app).get(endpoint())

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array')
			expect(response.body.pagination).to.have.all.keys('limit', 'page', 'totalPages', 'totalCount')
		})

		it('should return users with custom pagination', async () => {
			const response = await request(app).get(endpoint()).query({ limit: 2, page: 1 })

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array').with.length.lessThanOrEqual(2)
		})

		it('should return users filtered by search term', async () => {
			const response = await request(app).get(endpoint()).query({ search: 'John' })

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array')

			const foundUser = response.body.users.find((u: { firstName: string }) => u.firstName === 'John')
			expect(foundUser.lastName).to.equal('Doe')
		})

		it('should return users filtered by specific userIDs', async () => {
			const targetUser = testUsers[0]

			const response = await request(app).get(endpoint()).query({ userIDs: targetUser.id })

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array').with.length(1)
			expect(response.body.users[0].id).to.equal(targetUser.id)
			expect(response.body.users[0].email).to.equal(targetUser.email)
		})

		it('should return users filtered by multiple userIDs', async () => {
			const targetIDs = testUsers.map((u) => u.id)

			const response = await request(app).get(endpoint()).query({ userIDs: targetIDs })

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array').with.length(testUsers.length)
			const returnedIDs = response.body.users.map((u: { id: string }) => u.id)
			expect(returnedIDs).to.include.members(targetIDs)
		})

		it('should return users ordered by email', async () => {
			const response = await request(app)
				.get(endpoint())
				.query({
					order: 'email:asc',
					userIDs: testUsers.map((u) => u.id)
				})

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array')

			const emails = response.body.users.map((u: { email: string }) => u.email)
			const sortedEmails = [...emails].sort()
			expect(emails).to.deep.equal(sortedEmails)
		})

		it('should return users ordered by fullName', async () => {
			const response = await request(app)
				.get(endpoint())
				.query({
					order: 'fullName:asc',
					userIDs: testUsers.map((u) => u.id)
				})

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.users).to.be.an('array')

			// fullName orders by lastName, then firstName
			const lastNames = response.body.users.map((u: { lastName: string }) => u.lastName)
			const sortedLastNames = [...lastNames].sort()
			expect(lastNames).to.deep.equal(sortedLastNames)
		})

		it('should return correct pagination metadata', async () => {
			const limit = 1
			const response = await request(app)
				.get(endpoint())
				.query({
					limit,
					page: 1,
					userIDs: testUsers.map((u) => u.id)
				})

			expect(response.status).to.equal(200)
			const validation = responseSchema.validate(response.body)
			expect(validation.error).to.be.equal(undefined)

			expect(response.body.pagination).to.have.all.keys('limit', 'page', 'totalPages', 'totalCount')
		})
	})
})
