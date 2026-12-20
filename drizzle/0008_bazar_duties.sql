CREATE TABLE "bazar_duties" (
	"mess_id" uuid NOT NULL,
	"date" date NOT NULL,
	"membership_id" uuid NOT NULL,
	CONSTRAINT "bazar_duties_mess_id_date_pk" PRIMARY KEY("mess_id","date")
);
--> statement-breakpoint
ALTER TABLE "bazar_duties" ADD CONSTRAINT "bazar_duties_mess_id_messes_id_fk" FOREIGN KEY ("mess_id") REFERENCES "public"."messes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bazar_duties" ADD CONSTRAINT "bazar_duties_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;