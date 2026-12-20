ALTER TYPE "public"."bazar_category" ADD VALUE 'store';--> statement-breakpoint
CREATE TABLE "rents" (
	"membership_id" uuid NOT NULL,
	"from_month" date NOT NULL,
	"amount_paisa" integer NOT NULL,
	CONSTRAINT "rents_membership_id_from_month_pk" PRIMARY KEY("membership_id","from_month"),
	CONSTRAINT "rent_not_negative" CHECK ("rents"."amount_paisa" >= 0)
);
--> statement-breakpoint
ALTER TABLE "messes" ADD COLUMN "uses_deposits" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "messes" ADD COLUMN "uses_bills" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bills" ADD COLUMN "paid_by" uuid;--> statement-breakpoint
ALTER TABLE "rents" ADD CONSTRAINT "rents_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_paid_by_memberships_id_fk" FOREIGN KEY ("paid_by") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;