CREATE TABLE "academic_calendars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"university_id" uuid NOT NULL,
	"name" text NOT NULL,
	"semester" smallint NOT NULL,
	"session" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"weeks" smallint DEFAULT 12 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "academic_calendars_universityId_semester_session_unique" UNIQUE("university_id","semester","session"),
	CONSTRAINT "academic_calendars_semester" CHECK ("academic_calendars"."semester" in (1, 2)),
	CONSTRAINT "academic_calendars_weeks" CHECK ("academic_calendars"."weeks" between 1 and 20),
	CONSTRAINT "academic_calendars_dates" CHECK ("academic_calendars"."ends_on" > "academic_calendars"."starts_on")
);
--> statement-breakpoint
ALTER TABLE "class_terms" DROP CONSTRAINT "class_terms_classId_level_semester_session_unique";--> statement-breakpoint
ALTER TABLE "class_terms" DROP CONSTRAINT "class_terms_semester";--> statement-breakpoint
ALTER TABLE "class_terms" DROP CONSTRAINT "class_terms_weeks";--> statement-breakpoint
ALTER TABLE "class_terms" ADD COLUMN "calendar_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "academic_calendars" ADD CONSTRAINT "academic_calendars_university_id_universities_id_fk" FOREIGN KEY ("university_id") REFERENCES "public"."universities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "academic_calendars_university_id_index" ON "academic_calendars" USING btree ("university_id");--> statement-breakpoint
ALTER TABLE "class_terms" ADD CONSTRAINT "class_terms_calendar_id_academic_calendars_id_fk" FOREIGN KEY ("calendar_id") REFERENCES "public"."academic_calendars"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "class_terms_calendar_id_index" ON "class_terms" USING btree ("calendar_id");--> statement-breakpoint
ALTER TABLE "class_terms" DROP COLUMN "semester";--> statement-breakpoint
ALTER TABLE "class_terms" DROP COLUMN "session";--> statement-breakpoint
ALTER TABLE "class_terms" DROP COLUMN "starts_on";--> statement-breakpoint
ALTER TABLE "class_terms" DROP COLUMN "weeks";--> statement-breakpoint
ALTER TABLE "class_terms" ADD CONSTRAINT "class_terms_classId_calendarId_unique" UNIQUE("class_id","calendar_id");