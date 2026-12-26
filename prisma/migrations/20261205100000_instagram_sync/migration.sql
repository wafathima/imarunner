-- AlterEnum
ALTER TYPE "JobType" ADD VALUE 'INSTAGRAM_SYNC';


-- CreateTable
CREATE TABLE "social_posts" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'INSTAGRAM',
    "externalId" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL,
    "caption" TEXT,
    "imageUrl" TEXT,
    "permalink" TEXT NOT NULL,
    "postedAt" TIMESTAMP(3) NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_post_shoes" (
    "postId" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,

    CONSTRAINT "social_post_shoes_pkey" PRIMARY KEY ("postId","generationId")
);

-- CreateIndex
CREATE UNIQUE INDEX "social_posts_externalId_key" ON "social_posts"("externalId");

-- CreateIndex
CREATE INDEX "social_posts_platform_hidden_postedAt_idx" ON "social_posts"("platform", "hidden", "postedAt");

-- CreateIndex
CREATE INDEX "social_post_shoes_generationId_idx" ON "social_post_shoes"("generationId");

-- AddForeignKey
ALTER TABLE "social_post_shoes" ADD CONSTRAINT "social_post_shoes_postId_fkey" FOREIGN KEY ("postId") REFERENCES "social_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_post_shoes" ADD CONSTRAINT "social_post_shoes_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

