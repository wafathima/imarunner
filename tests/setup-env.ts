// Tests always run against a dedicated database and never against development/production data.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://runspec:runspec@localhost:5432/runspec_test";
process.env.REDIS_URL = "";
process.env.APP_URL = "http://localhost:3000";
process.env.SESSION_SECRET = "test-secret";
delete process.env.SMTP_HOST;
delete process.env.AMAZON_PAAPI_ACCESS_KEY;
delete process.env.FLIPKART_AFFILIATE_ID;
