ALTER TABLE "affiliate_clicks" ALTER COLUMN "listingId" DROP NOT NULL;
ALTER TABLE "affiliate_clicks" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'listing';
