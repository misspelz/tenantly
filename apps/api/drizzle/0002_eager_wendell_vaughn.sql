CREATE TABLE "property_assignments" (
	"property_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "owner_user_id" uuid;--> statement-breakpoint
DO $$
DECLARE
	owner_count integer;
	owner_id uuid;
BEGIN
	IF EXISTS (SELECT 1 FROM "properties" WHERE "owner_user_id" IS NULL) THEN
		SELECT count(*) INTO owner_count FROM "users" WHERE "role" = 'owner';
		IF owner_count <> 1 THEN
			RAISE EXCEPTION 'Cannot assign existing properties safely: expected exactly one owner, found %. Map property ownership before retrying this migration.', owner_count;
		END IF;

		SELECT "id" INTO owner_id FROM "users" WHERE "role" = 'owner' LIMIT 1;
		UPDATE "properties" SET "owner_user_id" = owner_id WHERE "owner_user_id" IS NULL;
	END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "properties" ALTER COLUMN "owner_user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "property_assignments" ADD CONSTRAINT "property_assignments_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_assignments" ADD CONSTRAINT "property_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "property_assignments_property_user_unique" ON "property_assignments" USING btree ("property_id","user_id");--> statement-breakpoint
CREATE INDEX "property_assignments_user_id_idx" ON "property_assignments" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "properties_owner_user_id_idx" ON "properties" USING btree ("owner_user_id");