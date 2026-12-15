CREATE TABLE "PageReaction" (
	"pageId" text NOT NULL,
	"ipAddress" text NOT NULL,
	"reactionType" text NOT NULL,
	"count" integer NOT NULL,
	"createdAt" timestamp (3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp (3) NOT NULL,
	CONSTRAINT "PageReaction_pkey" PRIMARY KEY("pageId","ipAddress","reactionType")
);
--> statement-breakpoint
ALTER TABLE "PageReaction" ADD CONSTRAINT "PageReaction_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "public"."Page"("id") ON DELETE cascade ON UPDATE cascade;