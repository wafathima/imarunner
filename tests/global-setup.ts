import { execSync } from "child_process";

/** Reset the test database and apply migrations + seed once per run. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://runspec:runspec@localhost:5432/runspec_test";
  const env = { ...process.env, DATABASE_URL: url, REDIS_URL: "" };
  execSync(`psql "${url}" -qc "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"`, { stdio: "inherit", env });
  execSync("npx prisma migrate deploy", { stdio: "ignore", env });
  execSync("npx tsx prisma/seed.ts", { stdio: "ignore", env: { ...env, ADMIN_EMAIL: "admin@test.local", ADMIN_PASSWORD: "TestAdmin12345" } });
}
