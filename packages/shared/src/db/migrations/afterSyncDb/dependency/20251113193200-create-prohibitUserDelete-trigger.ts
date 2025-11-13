import { QueryInterface, QueryTypes } from 'sequelize'

const hintText = `User cannot be hard-deleted, use soft-delete instead.`.replaceAll('\n', ' ')

export async function up(queryInterface: QueryInterface) {
	try {
		await queryInterface.sequelize.query(
			/* SQL */ `
				CREATE OR REPLACE FUNCTION "public"."prohibit_user_delete_operation"() RETURNS "pg_catalog"."trigger" AS $$
				BEGIN
					-- function is triggered for DELETE operation
					RAISE EXCEPTION 'Prohibited user delete operation --> (%)', OLD."id"
						USING HINT = '${hintText}';
				END;
				$$LANGUAGE plpgsql VOLATILE
			`,
			{
				type: QueryTypes.RAW
			}
		)

		await queryInterface.sequelize.query(
			/* SQL */ `
				CREATE TRIGGER "users_prohibit_user_delete_operation"
				BEFORE DELETE ON "public"."users"
				FOR EACH ROW
				EXECUTE PROCEDURE "public"."prohibit_user_delete_operation"()
			`,
			{
				type: QueryTypes.RAW
			}
		)

		return await Promise.resolve()
	} catch (err) {
		return Promise.reject(err)
	}
}

export function down() {
	throw new Error('Not implemented function')
}
