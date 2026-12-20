CREATE TABLE "meals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"membership_id" uuid NOT NULL,
	"date" date NOT NULL,
	"lunch" boolean DEFAULT true NOT NULL,
	"dinner" boolean DEFAULT true NOT NULL,
	"guest_lunch" smallint DEFAULT 0 NOT NULL,
	"guest_dinner" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "one_meal_row_per_day" UNIQUE("membership_id","date"),
	CONSTRAINT "guests_in_range" CHECK ("meals"."guest_lunch" between 0 and 20 and "meals"."guest_dinner" between 0 and 20)
);
--> statement-breakpoint
ALTER TABLE "meals" ADD CONSTRAINT "meals_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;