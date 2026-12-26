-- CreateEnum
CREATE TYPE "DataOrigin" AS ENUM ('DEMO_SEED', 'OFFICIAL', 'RETAILER', 'LAB', 'EDITORIAL', 'USER', 'MANUAL');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('VERIFIED', 'PENDING', 'UNVERIFIED', 'CONFLICT');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ReleaseStatus" AS ENUM ('RUMOURED', 'ANNOUNCED', 'UPCOMING', 'RELEASED', 'DISCONTINUED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MEN', 'WOMEN', 'UNISEX');

-- CreateEnum
CREATE TYPE "CushioningLevel" AS ENUM ('MINIMAL', 'MODERATE', 'BALANCED', 'HIGH', 'MAX');

-- CreateEnum
CREATE TYPE "StabilityLevel" AS ENUM ('NEUTRAL', 'STABLE_NEUTRAL', 'STABILITY', 'MOTION_CONTROL');

-- CreateEnum
CREATE TYPE "PlateType" AS ENUM ('NONE', 'CARBON', 'NYLON', 'TPU', 'PEBAX', 'FIBERGLASS', 'OTHER');

-- CreateEnum
CREATE TYPE "Surface" AS ENUM ('ROAD', 'TRAIL', 'TRACK', 'TREADMILL', 'MIXED');

-- CreateEnum
CREATE TYPE "Usage" AS ENUM ('DAILY', 'LONG_RUN', 'TEMPO', 'RACE', 'RECOVERY', 'TRAIL', 'INTERVALS', 'BEGINNER');

-- CreateEnum
CREATE TYPE "WidthOption" AS ENUM ('NARROW', 'STANDARD', 'WIDE', 'EXTRA_WIDE');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('ACTIVE', 'UNAVAILABLE', 'BROKEN_LINK', 'PENDING_MATCH', 'REMOVED');

-- CreateEnum
CREATE TYPE "DataSourceType" AS ENUM ('BRAND_CATALOG', 'RETAILER_API', 'AFFILIATE_FEED', 'PRESS_RSS', 'THIRD_PARTY', 'MANUAL');

-- CreateEnum
CREATE TYPE "ConnectorKind" AS ENUM ('AMAZON_PAAPI', 'FLIPKART_AFFILIATE', 'PRODUCT_FEED', 'RSS', 'MANUAL');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('PRODUCT_DISCOVERY', 'BRAND_MONITOR', 'PRICE_SYNC', 'STOCK_SYNC', 'LINK_VERIFICATION', 'REVIEW_SYNC', 'INTEGRATION_HEALTH', 'PRICE_ALERTS', 'SCHEDULED_PUBLISH', 'EMAIL_DISPATCH', 'STALE_DATA_SCAN');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'PARTIAL', 'FAILED', 'SKIPPED_NOT_CONNECTED');

-- CreateEnum
CREATE TYPE "JobTrigger" AS ENUM ('SCHEDULED', 'MANUAL', 'RETRY');

-- CreateEnum
CREATE TYPE "LogLevel" AS ENUM ('DEBUG', 'INFO', 'WARN', 'ERROR');

-- CreateEnum
CREATE TYPE "DiscoveryType" AS ENUM ('NEW_PRODUCT', 'NEW_GENERATION', 'UPCOMING_RELEASE', 'NEW_COLOURWAY', 'SPEC_UPDATE', 'DESCRIPTION_UPDATE', 'DISCONTINUED', 'NEW_LISTING', 'PRICE_UPDATE', 'ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "DiscoveryStatus" AS ENUM ('NEW', 'AUTO_APPLIED', 'QUEUED', 'APPROVED', 'REJECTED', 'DUPLICATE', 'INVALID', 'IGNORED');

-- CreateEnum
CREATE TYPE "ChangeType" AS ENUM ('PRICE', 'STOCK', 'AFFILIATE_LINK', 'NEW_LISTING', 'NEW_MODEL', 'NEW_GENERATION', 'SPEC_CHANGE', 'NEW_COLOURWAY', 'DESCRIPTION', 'RELEASE_INFO', 'DISCONTINUED', 'EXPERT_REVIEW', 'BUYING_GUIDE', 'PERFORMANCE_ASSESSMENT');

-- CreateEnum
CREATE TYPE "PublishingMode" AS ENUM ('AUTO', 'APPROVAL', 'EDITORIAL');

-- CreateEnum
CREATE TYPE "QueueStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('ACTIVE', 'TRIGGERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ArticleType" AS ENUM ('REVIEW', 'BUYING_GUIDE', 'COMPARISON', 'BRAND', 'TECHNOLOGY', 'RELEASE', 'RANKING', 'PRICE_GUIDE');

-- CreateEnum
CREATE TYPE "ArticleStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "SubscriberStatus" AS ENUM ('PENDING', 'CONFIRMED', 'UNSUBSCRIBED');

-- CreateEnum
CREATE TYPE "EmailStatus" AS ENUM ('QUEUED', 'SENT', 'FAILED', 'NOT_CONFIGURED');

-- CreateEnum
CREATE TYPE "TokenType" AS ENUM ('EMAIL_VERIFY', 'PASSWORD_RESET');

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP(3),
    "passwordHash" TEXT,
    "name" TEXT,
    "roleId" TEXT NOT NULL,
    "googleId" TEXT,
    "disabledAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "displayName" TEXT,
    "bio" TEXT,
    "avatarUrl" TEXT,
    "runningExperience" TEXT,
    "weeklyKm" INTEGER,
    "shoeSizeUk" DECIMAL(4,1),
    "favouriteBrandIds" TEXT[],
    "notifyPriceDrops" BOOLEAN NOT NULL DEFAULT true,
    "notifyNewReleases" BOOLEAN NOT NULL DEFAULT true,
    "notifyWishlist" BOOLEAN NOT NULL DEFAULT true,
    "notifyEmail" BOOLEAN NOT NULL DEFAULT true,
    "marketingConsentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT,
    "receivesOpsEmail" BOOLEAN NOT NULL DEFAULT true,
    "lastAdminActionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipHash" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "TokenType" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brands" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT,
    "foundedYear" INTEGER,
    "description" TEXT,
    "officialUrl" TEXT,
    "logoText" TEXT,
    "accentColor" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brand_sources" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "dataSourceId" TEXT,
    "kind" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "brand_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoe_models" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "family" TEXT,
    "description" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shoe_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoe_generations" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "generationLabel" TEXT,
    "generationNumber" INTEGER,
    "releaseYear" INTEGER,
    "releaseDate" DATE,
    "releaseStatus" "ReleaseStatus" NOT NULL DEFAULT 'RELEASED',
    "gender" "Gender" NOT NULL DEFAULT 'UNISEX',
    "description" TEXT,
    "officialUrl" TEXT,
    "countryAvailability" TEXT[],
    "previousGenerationId" TEXT,
    "dataOrigin" "DataOrigin" NOT NULL DEFAULT 'MANUAL',
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "publishStatus" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "isSponsored" BOOLEAN NOT NULL DEFAULT false,
    "popularityScore" INTEGER NOT NULL DEFAULT 0,
    "avgRating" DECIMAL(3,2),
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "lowestPrice" DECIMAL(10,2),
    "lowestPriceMrp" DECIMAL(10,2),
    "lowestPriceListingId" TEXT,
    "lastPriceCheckAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shoe_generations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoe_specifications" (
    "id" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "weightGrams" INTEGER,
    "weightReference" TEXT,
    "heelStackMm" DECIMAL(4,1),
    "forefootStackMm" DECIMAL(4,1),
    "dropMm" DECIMAL(4,1),
    "midsoleMaterial" TEXT,
    "midsoleTechnology" TEXT,
    "outsoleMaterial" TEXT,
    "upperMaterial" TEXT,
    "cushioning" "CushioningLevel",
    "stability" "StabilityLevel",
    "pronationGuidance" TEXT,
    "widthOptions" "WidthOption"[],
    "waterproof" BOOLEAN,
    "rockPlate" BOOLEAN,
    "plateType" "PlateType",
    "removableInsole" BOOLEAN,
    "flexibility" TEXT,
    "surfaces" "Surface"[],
    "usages" "Usage"[],
    "availableSizes" TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shoe_specifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "specification_sources" (
    "id" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "origin" "DataOrigin" NOT NULL,
    "dataSourceId" TEXT,
    "sourceUrl" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "specification_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "specification_history" (
    "id" TEXT NOT NULL,
    "generationId" TEXT,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "previousValue" JSONB,
    "newValue" JSONB,
    "origin" "DataOrigin" NOT NULL,
    "dataSourceId" TEXT,
    "sourceUrl" TEXT,
    "approvalStatus" "QueueStatus" NOT NULL DEFAULT 'APPROVED',
    "approvedById" TEXT,
    "queueItemId" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "specification_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "performance_assessments" (
    "id" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "dimension" TEXT NOT NULL,
    "score" INTEGER,
    "label" TEXT,
    "basis" "DataOrigin" NOT NULL,
    "evidence" TEXT,
    "authorId" TEXT,
    "status" "QueueStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "performance_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoe_images" (
    "id" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "variantId" TEXT,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "credit" TEXT,
    "licence" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shoe_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoe_variants" (
    "id" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "colourway" TEXT NOT NULL,
    "styleCode" TEXT,
    "gender" "Gender",
    "status" "ReleaseStatus" NOT NULL DEFAULT 'RELEASED',
    "dataOrigin" "DataOrigin" NOT NULL DEFAULT 'MANUAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shoe_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoe_sizes" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "system" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "width" "WidthOption" NOT NULL DEFAULT 'STANDARD',

    CONSTRAINT "shoe_sizes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoe_categories" (
    "generationId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "shoe_categories_pkey" PRIMARY KEY ("generationId","categoryId")
);

-- CreateTable
CREATE TABLE "retailers" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "websiteUrl" TEXT NOT NULL,
    "allowedDomains" TEXT[],
    "country" TEXT NOT NULL DEFAULT 'IN',
    "affiliateProgram" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "retailers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "retailer_integrations" (
    "id" TEXT NOT NULL,
    "retailerId" TEXT NOT NULL,
    "dataSourceId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "retailer_integrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "retailer_listings" (
    "id" TEXT NOT NULL,
    "retailerId" TEXT NOT NULL,
    "generationId" TEXT,
    "variantId" TEXT,
    "externalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "affiliateUrl" TEXT,
    "imageUrl" TEXT,
    "mrp" DECIMAL(10,2),
    "price" DECIMAL(10,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "inStock" BOOLEAN,
    "sizesAvailable" TEXT[],
    "status" "ListingStatus" NOT NULL DEFAULT 'PENDING_MATCH',
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "dataSourceId" TEXT,
    "lastCheckedAt" TIMESTAMP(3),
    "lastChangedAt" TIMESTAMP(3),
    "lastLinkCheckAt" TIMESTAMP(3),
    "linkCheckStatus" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "retailer_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_history" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "generationId" TEXT,
    "retailerId" TEXT NOT NULL,
    "size" TEXT,
    "mrp" DECIMAL(10,2),
    "price" DECIMAL(10,2) NOT NULL,
    "discountPct" DECIMAL(5,2),
    "currency" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "dataSourceId" TEXT,
    "syncJobId" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_history" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "inStock" BOOLEAN NOT NULL,
    "sizes" TEXT[],
    "syncJobId" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "affiliate_clicks" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "retailerId" TEXT NOT NULL,
    "generationId" TEXT,
    "userId" TEXT,
    "sessionKey" TEXT,
    "referrerPath" TEXT,
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "affiliate_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "affiliate_conversions" (
    "id" TEXT NOT NULL,
    "retailerId" TEXT NOT NULL,
    "externalRef" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "commission" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "brandName" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "affiliate_conversions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_alerts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "size" TEXT,
    "targetPrice" DECIMAL(10,2) NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'ACTIVE',
    "triggeredAt" TIMESTAMP(3),
    "triggeredPrice" DECIMAL(10,2),
    "triggeredListingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "price_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "overall" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "runningExperience" TEXT,
    "weeklyKm" INTEGER,
    "dateOfUse" DATE,
    "kmUsed" INTEGER,
    "verifiedPurchase" BOOLEAN NOT NULL DEFAULT false,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "moderationNote" TEXT,
    "helpfulCount" INTEGER NOT NULL DEFAULT 0,
    "reportCount" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_ratings" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "aspect" TEXT NOT NULL,
    "score" INTEGER NOT NULL,

    CONSTRAINT "review_ratings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_votes" (
    "reviewId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_votes_pkey" PRIMARY KEY ("reviewId","userId")
);

-- CreateTable
CREATE TABLE "review_reports" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wishlists" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'My wishlist',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wishlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wishlist_items" (
    "id" TEXT NOT NULL,
    "wishlistId" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "preferredSize" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wishlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comparisons" (
    "id" TEXT NOT NULL,
    "shareKey" TEXT NOT NULL,
    "userId" TEXT,
    "title" TEXT,
    "saved" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comparisons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comparison_items" (
    "id" TEXT NOT NULL,
    "comparisonId" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "comparison_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_recommendations" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "sessionKey" TEXT,
    "answers" JSONB NOT NULL,
    "results" JSONB NOT NULL,
    "narrative" TEXT,
    "engine" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'info',
    "readAt" TIMESTAMP(3),
    "emailStatus" "EmailStatus",
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "ArticleType" NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT,
    "bodyMd" TEXT NOT NULL,
    "coverImageUrl" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "publishAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "authorId" TEXT,
    "isSponsored" BOOLEAN NOT NULL DEFAULT false,
    "generationIds" TEXT[],
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_revisions" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "bodyMd" TEXT NOT NULL,
    "editorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "article_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buying_guides" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "categoryId" TEXT,
    "audience" TEXT,
    "budgetMaxInr" INTEGER,

    CONSTRAINT "buying_guides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "newsletter_subscribers" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "topics" TEXT[],
    "status" "SubscriberStatus" NOT NULL DEFAULT 'PENDING',
    "confirmTokenHash" TEXT,
    "unsubscribeToken" TEXT NOT NULL,
    "confirmedAt" TIMESTAMP(3),
    "unsubscribedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "newsletter_subscribers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_outbox" (
    "id" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "html" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" "EmailStatus" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_messages" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "handled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "path" TEXT,
    "userId" TEXT,
    "sessionKey" TEXT,
    "entityId" TEXT,
    "props" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placements" (
    "id" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "generationId" TEXT,
    "label" TEXT NOT NULL DEFAULT 'Sponsored',
    "sponsorName" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_sources" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DataSourceType" NOT NULL,
    "connector" "ConnectorKind" NOT NULL,
    "endpoint" TEXT,
    "authMethod" TEXT NOT NULL,
    "credentialEnvKeys" TEXT[],
    "config" JSONB NOT NULL DEFAULT '{}',
    "brandId" TEXT,
    "retailerId" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "rateLimitPerMinute" INTEGER NOT NULL DEFAULT 30,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "lastSuccessAt" TIMESTAMP(3),
    "lastAttemptAt" TIMESTAMP(3),
    "lastError" TEXT,
    "lastErrorAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "data_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_records" (
    "id" TEXT NOT NULL,
    "dataSourceId" TEXT NOT NULL,
    "syncJobId" TEXT,
    "type" "DiscoveryType" NOT NULL,
    "externalId" TEXT,
    "rawTitle" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "payload" JSONB NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "brandId" TEXT,
    "parsedModel" TEXT,
    "parsedGeneration" TEXT,
    "matchedGenerationId" TEXT,
    "duplicateOfId" TEXT,
    "confidence" DECIMAL(4,3),
    "validationIssues" JSONB NOT NULL DEFAULT '[]',
    "status" "DiscoveryStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discovery_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_queue" (
    "id" TEXT NOT NULL,
    "discoveryRecordId" TEXT,
    "changeType" "ChangeType" NOT NULL,
    "mode" "PublishingMode" NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "title" TEXT NOT NULL,
    "currentData" JSONB,
    "proposedData" JSONB NOT NULL,
    "conflicts" JSONB NOT NULL DEFAULT '[]',
    "sourceUrl" TEXT,
    "dataSourceId" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "status" "QueueStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_queue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publishing_rules" (
    "id" TEXT NOT NULL,
    "changeType" "ChangeType" NOT NULL,
    "mode" "PublishingMode" NOT NULL,
    "requireVerifiedSource" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "publishing_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_schedules" (
    "id" TEXT NOT NULL,
    "jobType" "JobType" NOT NULL,
    "cron" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "backoffMs" INTEGER NOT NULL DEFAULT 60000,
    "description" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_jobs" (
    "id" TEXT NOT NULL,
    "jobType" "JobType" NOT NULL,
    "dataSourceId" TEXT,
    "trigger" "JobTrigger" NOT NULL DEFAULT 'SCHEDULED',
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "attempt" INTEGER NOT NULL DEFAULT 1,
    "queueJobId" TEXT,
    "retryOfId" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "recordsProcessed" INTEGER NOT NULL DEFAULT 0,
    "recordsCreated" INTEGER NOT NULL DEFAULT 0,
    "recordsUpdated" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_logs" (
    "id" TEXT NOT NULL,
    "syncJobId" TEXT NOT NULL,
    "level" "LogLevel" NOT NULL,
    "message" TEXT NOT NULL,
    "context" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "before" JSONB,
    "after" JSONB,
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_key_key" ON "roles"("key");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- CreateIndex
CREATE INDEX "users_roleId_idx" ON "users"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_userId_key" ON "user_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_userId_key" ON "admin_users"("userId");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "auth_tokens_tokenHash_key" ON "auth_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "auth_tokens_userId_type_idx" ON "auth_tokens"("userId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "brands_name_key" ON "brands"("name");

-- CreateIndex
CREATE UNIQUE INDEX "brand_sources_brandId_url_key" ON "brand_sources"("brandId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "shoe_models_slug_key" ON "shoe_models"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "shoe_models_brandId_name_key" ON "shoe_models"("brandId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "shoe_generations_slug_key" ON "shoe_generations"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "shoe_generations_previousGenerationId_key" ON "shoe_generations"("previousGenerationId");

-- CreateIndex
CREATE INDEX "shoe_generations_modelId_idx" ON "shoe_generations"("modelId");

-- CreateIndex
CREATE INDEX "shoe_generations_publishStatus_releaseDate_idx" ON "shoe_generations"("publishStatus", "releaseDate");

-- CreateIndex
CREATE INDEX "shoe_generations_lowestPrice_idx" ON "shoe_generations"("lowestPrice");

-- CreateIndex
CREATE UNIQUE INDEX "shoe_specifications_generationId_key" ON "shoe_specifications"("generationId");

-- CreateIndex
CREATE UNIQUE INDEX "specification_sources_generationId_field_key" ON "specification_sources"("generationId", "field");

-- CreateIndex
CREATE INDEX "specification_history_generationId_changedAt_idx" ON "specification_history"("generationId", "changedAt");

-- CreateIndex
CREATE INDEX "specification_history_entityType_entityId_idx" ON "specification_history"("entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "performance_assessments_generationId_dimension_basis_key" ON "performance_assessments"("generationId", "dimension", "basis");

-- CreateIndex
CREATE INDEX "shoe_images_generationId_idx" ON "shoe_images"("generationId");

-- CreateIndex
CREATE UNIQUE INDEX "shoe_variants_generationId_colourway_key" ON "shoe_variants"("generationId", "colourway");

-- CreateIndex
CREATE UNIQUE INDEX "shoe_sizes_variantId_system_value_width_key" ON "shoe_sizes"("variantId", "system", "value", "width");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "shoe_categories_categoryId_idx" ON "shoe_categories"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "retailers_slug_key" ON "retailers"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "retailer_integrations_retailerId_dataSourceId_purpose_key" ON "retailer_integrations"("retailerId", "dataSourceId", "purpose");

-- CreateIndex
CREATE INDEX "retailer_listings_generationId_status_idx" ON "retailer_listings"("generationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "retailer_listings_retailerId_externalId_key" ON "retailer_listings"("retailerId", "externalId");

-- CreateIndex
CREATE INDEX "price_history_generationId_recordedAt_idx" ON "price_history"("generationId", "recordedAt");

-- CreateIndex
CREATE INDEX "price_history_listingId_recordedAt_idx" ON "price_history"("listingId", "recordedAt");

-- CreateIndex
CREATE INDEX "stock_history_listingId_recordedAt_idx" ON "stock_history"("listingId", "recordedAt");

-- CreateIndex
CREATE INDEX "affiliate_clicks_createdAt_idx" ON "affiliate_clicks"("createdAt");

-- CreateIndex
CREATE INDEX "affiliate_clicks_retailerId_createdAt_idx" ON "affiliate_clicks"("retailerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "affiliate_conversions_retailerId_externalRef_key" ON "affiliate_conversions"("retailerId", "externalRef");

-- CreateIndex
CREATE INDEX "price_alerts_status_generationId_idx" ON "price_alerts"("status", "generationId");

-- CreateIndex
CREATE INDEX "reviews_generationId_status_idx" ON "reviews"("generationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "reviews_userId_generationId_key" ON "reviews"("userId", "generationId");

-- CreateIndex
CREATE UNIQUE INDEX "review_ratings_reviewId_aspect_key" ON "review_ratings"("reviewId", "aspect");

-- CreateIndex
CREATE UNIQUE INDEX "review_reports_reviewId_userId_key" ON "review_reports"("reviewId", "userId");

-- CreateIndex
CREATE INDEX "wishlists_userId_idx" ON "wishlists"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "wishlist_items_wishlistId_generationId_key" ON "wishlist_items"("wishlistId", "generationId");

-- CreateIndex
CREATE UNIQUE INDEX "comparisons_shareKey_key" ON "comparisons"("shareKey");

-- CreateIndex
CREATE INDEX "comparisons_userId_idx" ON "comparisons"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "comparison_items_comparisonId_generationId_key" ON "comparison_items"("comparisonId", "generationId");

-- CreateIndex
CREATE INDEX "notifications_userId_readAt_idx" ON "notifications"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_userId_dedupeKey_key" ON "notifications"("userId", "dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");

-- CreateIndex
CREATE INDEX "articles_status_publishedAt_idx" ON "articles"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "article_revisions_articleId_createdAt_idx" ON "article_revisions"("articleId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "buying_guides_articleId_key" ON "buying_guides"("articleId");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscribers_email_key" ON "newsletter_subscribers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscribers_confirmTokenHash_key" ON "newsletter_subscribers"("confirmTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscribers_unsubscribeToken_key" ON "newsletter_subscribers"("unsubscribeToken");

-- CreateIndex
CREATE INDEX "email_outbox_status_createdAt_idx" ON "email_outbox"("status", "createdAt");

-- CreateIndex
CREATE INDEX "analytics_events_type_createdAt_idx" ON "analytics_events"("type", "createdAt");

-- CreateIndex
CREATE INDEX "analytics_events_entityId_idx" ON "analytics_events"("entityId");

-- CreateIndex
CREATE UNIQUE INDEX "data_sources_key_key" ON "data_sources"("key");

-- CreateIndex
CREATE INDEX "discovery_records_status_createdAt_idx" ON "discovery_records"("status", "createdAt");

-- CreateIndex
CREATE INDEX "discovery_records_type_createdAt_idx" ON "discovery_records"("type", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_records_dataSourceId_payloadHash_key" ON "discovery_records"("dataSourceId", "payloadHash");

-- CreateIndex
CREATE INDEX "verification_queue_status_createdAt_idx" ON "verification_queue"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "publishing_rules_changeType_key" ON "publishing_rules"("changeType");

-- CreateIndex
CREATE UNIQUE INDEX "job_schedules_jobType_key" ON "job_schedules"("jobType");

-- CreateIndex
CREATE INDEX "sync_jobs_jobType_createdAt_idx" ON "sync_jobs"("jobType", "createdAt");

-- CreateIndex
CREATE INDEX "sync_jobs_status_createdAt_idx" ON "sync_jobs"("status", "createdAt");

-- CreateIndex
CREATE INDEX "sync_jobs_dataSourceId_createdAt_idx" ON "sync_jobs"("dataSourceId", "createdAt");

-- CreateIndex
CREATE INDEX "sync_logs_syncJobId_createdAt_idx" ON "sync_logs"("syncJobId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_sources" ADD CONSTRAINT "brand_sources_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "brands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_sources" ADD CONSTRAINT "brand_sources_dataSourceId_fkey" FOREIGN KEY ("dataSourceId") REFERENCES "data_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_models" ADD CONSTRAINT "shoe_models_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_generations" ADD CONSTRAINT "shoe_generations_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "shoe_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_generations" ADD CONSTRAINT "shoe_generations_previousGenerationId_fkey" FOREIGN KEY ("previousGenerationId") REFERENCES "shoe_generations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_specifications" ADD CONSTRAINT "shoe_specifications_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specification_sources" ADD CONSTRAINT "specification_sources_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specification_sources" ADD CONSTRAINT "specification_sources_dataSourceId_fkey" FOREIGN KEY ("dataSourceId") REFERENCES "data_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specification_history" ADD CONSTRAINT "specification_history_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "performance_assessments" ADD CONSTRAINT "performance_assessments_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_images" ADD CONSTRAINT "shoe_images_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_images" ADD CONSTRAINT "shoe_images_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "shoe_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_variants" ADD CONSTRAINT "shoe_variants_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_sizes" ADD CONSTRAINT "shoe_sizes_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "shoe_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_categories" ADD CONSTRAINT "shoe_categories_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoe_categories" ADD CONSTRAINT "shoe_categories_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retailer_integrations" ADD CONSTRAINT "retailer_integrations_retailerId_fkey" FOREIGN KEY ("retailerId") REFERENCES "retailers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retailer_integrations" ADD CONSTRAINT "retailer_integrations_dataSourceId_fkey" FOREIGN KEY ("dataSourceId") REFERENCES "data_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retailer_listings" ADD CONSTRAINT "retailer_listings_retailerId_fkey" FOREIGN KEY ("retailerId") REFERENCES "retailers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retailer_listings" ADD CONSTRAINT "retailer_listings_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retailer_listings" ADD CONSTRAINT "retailer_listings_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "shoe_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retailer_listings" ADD CONSTRAINT "retailer_listings_dataSourceId_fkey" FOREIGN KEY ("dataSourceId") REFERENCES "data_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "retailer_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_retailerId_fkey" FOREIGN KEY ("retailerId") REFERENCES "retailers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_history" ADD CONSTRAINT "stock_history_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "retailer_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_clicks" ADD CONSTRAINT "affiliate_clicks_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "retailer_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_alerts" ADD CONSTRAINT "price_alerts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_alerts" ADD CONSTRAINT "price_alerts_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_ratings" ADD CONSTRAINT "review_ratings_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_votes" ADD CONSTRAINT "review_votes_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_votes" ADD CONSTRAINT "review_votes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_reports" ADD CONSTRAINT "review_reports_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_reports" ADD CONSTRAINT "review_reports_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_wishlistId_fkey" FOREIGN KEY ("wishlistId") REFERENCES "wishlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparisons" ADD CONSTRAINT "comparisons_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparison_items" ADD CONSTRAINT "comparison_items_comparisonId_fkey" FOREIGN KEY ("comparisonId") REFERENCES "comparisons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparison_items" ADD CONSTRAINT "comparison_items_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "shoe_generations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_recommendations" ADD CONSTRAINT "ai_recommendations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_revisions" ADD CONSTRAINT "article_revisions_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buying_guides" ADD CONSTRAINT "buying_guides_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buying_guides" ADD CONSTRAINT "buying_guides_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_sources" ADD CONSTRAINT "data_sources_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_sources" ADD CONSTRAINT "data_sources_retailerId_fkey" FOREIGN KEY ("retailerId") REFERENCES "retailers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_records" ADD CONSTRAINT "discovery_records_dataSourceId_fkey" FOREIGN KEY ("dataSourceId") REFERENCES "data_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_records" ADD CONSTRAINT "discovery_records_matchedGenerationId_fkey" FOREIGN KEY ("matchedGenerationId") REFERENCES "shoe_generations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_queue" ADD CONSTRAINT "verification_queue_discoveryRecordId_fkey" FOREIGN KEY ("discoveryRecordId") REFERENCES "discovery_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_jobs" ADD CONSTRAINT "sync_jobs_dataSourceId_fkey" FOREIGN KEY ("dataSourceId") REFERENCES "data_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_logs" ADD CONSTRAINT "sync_logs_syncJobId_fkey" FOREIGN KEY ("syncJobId") REFERENCES "sync_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
