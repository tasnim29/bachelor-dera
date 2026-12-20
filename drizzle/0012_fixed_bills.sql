CREATE TABLE "fixed_bills" (
	"mess_id" uuid NOT NULL,
	"kind" "bill_kind" NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"from_month" date NOT NULL,
	"amount_paisa" integer NOT NULL,
	CONSTRAINT "fixed_bills_mess_id_kind_name_from_month_pk" PRIMARY KEY("mess_id","kind","name","from_month"),
	CONSTRAINT "fixed_bill_not_negative" CHECK ("fixed_bills"."amount_paisa" >= 0)
);
--> statement-breakpoint
ALTER TABLE "fixed_bills" ADD CONSTRAINT "fixed_bills_mess_id_messes_id_fk" FOREIGN KEY ("mess_id") REFERENCES "public"."messes"("id") ON DELETE no action ON UPDATE no action;