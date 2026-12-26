-- AlterTable
ALTER TABLE "reviews" ADD COLUMN     "sizing" TEXT;

-- AlterTable
ALTER TABLE "shoe_generations" ADD COLUMN     "fitNotes" TEXT,
ADD COLUMN     "fitSizing" TEXT,
ADD COLUMN     "fitToeBox" TEXT,
ADD COLUMN     "lowestObservedPrice" DECIMAL(10,2);

-- CreateTable
CREATE TABLE "shoe_videos" (
    "id" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'youtube',
    "videoId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "creator" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'review',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shoe_videos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_events" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "retailerId" TEXT,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "description" TEXT NOT NULL,
    "tips" TEXT,
    "photo" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sale_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shoe_videos_generationId_provider_videoId_key" ON "shoe_videos"("generationId", "provider", "videoId");

-- CreateIndex
CREATE UNIQUE INDEX "sale_events_slug_key" ON "sale_events"("slug");

-- AddForeignKey
ALTER TABLE "shoe_videos" ADD CONSTRAINT "shoe_videos_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;


