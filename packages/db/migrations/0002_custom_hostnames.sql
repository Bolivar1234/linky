ALTER TABLE "Page" ADD COLUMN "customDomainCloudflareId" text;--> statement-breakpoint
ALTER TABLE "Page" ADD COLUMN "customDomainStatus" text;--> statement-breakpoint
ALTER TABLE "Page" ADD COLUMN "customDomainInfo" jsonb;--> statement-breakpoint
ALTER TABLE "Page" ADD COLUMN "customDomainCheckedAt" timestamp (3);