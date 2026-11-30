CREATE TABLE "application_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"application_id" integer NOT NULL,
	"kind" text DEFAULT 'interview' NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" serial PRIMARY KEY NOT NULL,
	"company" text NOT NULL,
	"anonymous_name" text DEFAULT '某公司' NOT NULL,
	"role" text NOT NULL,
	"channel" text DEFAULT '' NOT NULL,
	"stage" integer DEFAULT 0 NOT NULL,
	"board_column" text DEFAULT 'applied' NOT NULL,
	"result" text DEFAULT 'active' NOT NULL,
	"visibility" text DEFAULT 'anonymous' NOT NULL,
	"applied_at" date NOT NULL,
	"stage_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "applications_stage_range" CHECK ("applications"."stage" between 0 and 5)
);
--> statement-breakpoint
ALTER TABLE "application_events" ADD CONSTRAINT "application_events_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "application_events_time_idx" ON "application_events" USING btree ("status","starts_at");--> statement-breakpoint
CREATE INDEX "applications_visibility_result_idx" ON "applications" USING btree ("visibility","result");