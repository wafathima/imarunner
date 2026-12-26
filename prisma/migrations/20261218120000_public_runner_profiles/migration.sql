-- Opt-in public runner profiles (off by default)
ALTER TABLE "user_profiles" ADD COLUMN "publicProfile" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "user_profiles" ADD COLUMN "publicHandle" TEXT;
ALTER TABLE "user_profiles" ADD COLUMN "publicBio" TEXT;
ALTER TABLE "user_profiles" ADD COLUMN "city" TEXT;
CREATE UNIQUE INDEX "user_profiles_publicHandle_key" ON "user_profiles"("publicHandle");
