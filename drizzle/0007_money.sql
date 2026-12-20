CREATE TYPE "public"."bazar_category" AS ENUM('rice', 'vegetables', 'fish', 'chicken', 'beef', 'eggs', 'dal', 'oil', 'spices', 'other');--> statement-breakpoint
CREATE TYPE "public"."bill_kind" AS ENUM('rent', 'wifi', 'gas', 'electricity', 'cook', 'other');--> statement-breakpoint
CREATE TYPE "public"."paid_from" AS ENUM('mess', 'shopper');--> statement-breakpoint
CREATE TABLE "bazar_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"category" "bazar_category" NOT NULL,
	"name" text,
	"amount_paisa" integer NOT NULL,
	"quantity_milli" integer,
	CONSTRAINT "bazar_amount_positive" CHECK ("bazar_items"."amount_paisa" > 0),
	CONSTRAINT "bazar_quantity_positive" CHECK ("bazar_items"."quantity_milli" > 0)
);
--> statement-breakpoint
CREATE TABLE "bazar_trips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mess_id" uuid NOT NULL,
	"date" date NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"shopper_id" uuid NOT NULL,
	"paid_from" "paid_from" DEFAULT 'mess' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bill_shares" (
	"bill_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"amount_paisa" integer NOT NULL,
	CONSTRAINT "bill_shares_bill_id_membership_id_pk" PRIMARY KEY("bill_id","membership_id")
);
--> statement-breakpoint
CREATE TABLE "bills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mess_id" uuid NOT NULL,
	"date" date NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" "bill_kind" NOT NULL,
	"name" text,
	"amount_paisa" integer NOT NULL,
	CONSTRAINT "bill_positive" CHECK ("bills"."amount_paisa" > 0)
);
--> statement-breakpoint
CREATE TABLE "deposits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mess_id" uuid NOT NULL,
	"date" date NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"membership_id" uuid NOT NULL,
	"amount_paisa" integer NOT NULL,
	CONSTRAINT "deposit_positive" CHECK ("deposits"."amount_paisa" > 0)
);
--> statement-breakpoint
ALTER TABLE "bazar_items" ADD CONSTRAINT "bazar_items_trip_id_bazar_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."bazar_trips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bazar_trips" ADD CONSTRAINT "bazar_trips_mess_id_messes_id_fk" FOREIGN KEY ("mess_id") REFERENCES "public"."messes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bazar_trips" ADD CONSTRAINT "bazar_trips_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bazar_trips" ADD CONSTRAINT "bazar_trips_shopper_id_memberships_id_fk" FOREIGN KEY ("shopper_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_mess_id_messes_id_fk" FOREIGN KEY ("mess_id") REFERENCES "public"."messes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_mess_id_messes_id_fk" FOREIGN KEY ("mess_id") REFERENCES "public"."messes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bazar_items_trip_id_idx" ON "bazar_items" USING btree ("trip_id");--> statement-breakpoint
CREATE INDEX "bazar_trips_mess_id_date_idx" ON "bazar_trips" USING btree ("mess_id","date");--> statement-breakpoint
CREATE INDEX "bills_mess_id_date_idx" ON "bills" USING btree ("mess_id","date");--> statement-breakpoint
CREATE INDEX "deposits_mess_id_date_idx" ON "deposits" USING btree ("mess_id","date");