/** Create or promote an administrator: npm run admin:create -- email@example.com "Strong password" [super_admin|admin|editor|data_steward] */
import { PrismaClient } from "@prisma/client";
import { hashPassword, passwordSchema } from "../lib/auth/password";

const prisma = new PrismaClient();
async function main() {
  const [email, password, roleKey = "super_admin"] = process.argv.slice(2);
  if (!email || !password) throw new Error('Usage: npm run admin:create -- <email> "<password>" [role]');
  passwordSchema.parse(password);
  const role = await prisma.role.findUniqueOrThrow({ where: { key: roleKey } });
  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    create: { email: email.toLowerCase(), name: "Administrator", passwordHash: await hashPassword(password), roleId: role.id, emailVerifiedAt: new Date(), profile: { create: {} } },
    update: { roleId: role.id, passwordHash: await hashPassword(password) },
  });
  await prisma.adminUser.upsert({ where: { userId: user.id }, create: { userId: user.id, title: role.name }, update: { title: role.name } });
  console.log(`✓ ${user.email} is now ${role.name}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => prisma.$disconnect());
