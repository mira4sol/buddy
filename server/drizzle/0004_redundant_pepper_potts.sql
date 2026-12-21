CREATE TYPE "public"."post_tag" AS ENUM('note', 'question', 'resource', 'announcement');--> statement-breakpoint
ALTER TABLE "posts" DROP CONSTRAINT "posts_shape";--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "tag" "post_tag";--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "course_id" uuid;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "pinned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "posts_course_id_index" ON "posts" USING btree ("course_id");--> statement-breakpoint
UPDATE "posts" SET "tag" = 'note' WHERE "kind" = 'note' AND "tag" IS NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_shape" CHECK (case "posts"."kind" when 'win' then "posts"."week_id" is not null and "posts"."body" is null and "posts"."tag" is null and "posts"."course_id" is null and "posts"."pinned_at" is null else "posts"."week_id" is null and "posts"."body" is not null and "posts"."tag" is not null end);