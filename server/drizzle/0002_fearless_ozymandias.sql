CREATE TYPE "public"."invite_kind" AS ENUM('class', 'admin');--> statement-breakpoint
ALTER TABLE "invite_links" ALTER COLUMN "class_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "invite_links" ADD COLUMN "kind" "invite_kind" DEFAULT 'class' NOT NULL;--> statement-breakpoint
ALTER TABLE "invite_links" ADD COLUMN "email" "citext";--> statement-breakpoint
ALTER TABLE "invite_links" ADD COLUMN "used_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "universities" ADD COLUMN "email_domain" text;--> statement-breakpoint
ALTER TABLE "universities" ADD COLUMN "strict_domain" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "invite_links_email_index" ON "invite_links" USING btree ("email");--> statement-breakpoint
ALTER TABLE "invite_links" ADD CONSTRAINT "invite_links_shape" CHECK (("invite_links"."kind" = 'class' and "invite_links"."class_id" is not null and "invite_links"."email" is null and "invite_links"."used_at" is null) or ("invite_links"."kind" = 'admin' and "invite_links"."class_id" is null and "invite_links"."email" is not null));--> statement-breakpoint
ALTER TABLE "universities" ADD CONSTRAINT "universities_strict_domain" CHECK (not "universities"."strict_domain" or ("universities"."email_domain" is not null and length(trim("universities"."email_domain")) > 0));--> statement-breakpoint
ALTER TABLE "universities" ADD CONSTRAINT "universities_email_domain_format" CHECK ("universities"."email_domain" is null or ("universities"."email_domain" = lower("universities"."email_domain") and position('@' in "universities"."email_domain") = 0));