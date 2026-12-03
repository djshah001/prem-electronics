ALTER TYPE "public"."otp_purpose" ADD VALUE IF NOT EXISTS 'customer_signup' BEFORE 'phone_change_current';--> statement-breakpoint
ALTER TYPE "public"."otp_purpose" ADD VALUE IF NOT EXISTS 'customer_password_reset' BEFORE 'phone_change_current';--> statement-breakpoint
ALTER TYPE "public"."otp_purpose" ADD VALUE IF NOT EXISTS 'admin_password_reset' BEFORE 'phone_change_current';--> statement-breakpoint
ALTER TABLE IF EXISTS "issued_invoices" DROP CONSTRAINT IF EXISTS "issued_invoices_template_version_id_invoice_template_versions_id_fk";--> statement-breakpoint
ALTER TABLE IF EXISTS "issued_invoices" DROP CONSTRAINT IF EXISTS "issued_invoices_template_version_id_invoice_template_versions_i";--> statement-breakpoint
DROP TABLE IF EXISTS "invoice_template_versions" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "invoice_templates" CASCADE;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "customer_email" varchar(255);