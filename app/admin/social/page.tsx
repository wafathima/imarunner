import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { instagramHandle, instagramStatus } from "@/lib/instagram";
import { timeAgo } from "@/lib/format";
import { DEFAULT_SCHEDULES } from "@/lib/jobs/queue";
import { AdminHeader } from "@/components/admin-page";
import { ActionButton } from "@/components/admin-ui";
import { Badge, StatusPill } from "@/components/ui";

export const metadata = { title: "Instagram" };

export default async function SocialAdmin() {
  const u = await requirePermission("content.write");
  const [st, posts, schedule] = await Promise.all([
    instagramStatus(),
    prisma.socialPost.findMany({ orderBy: { postedAt: "desc" }, take: 60, include: { shoes: { include: { generation: { select: { slug: true, name: true } } } } } }),
    prisma.jobSchedule.findUnique({ where: { jobType: "INSTAGRAM_SYNC" } }),
  ]);
  const handle = instagramHandle();
  const publish = can(u.permissions, "content.publish");
  return (
    <div className="space-y-6">
      <AdminHeader title="Instagram" subtitle="Post on Instagram as usual — I’m a Runner mirrors your posts onto the website automatically and links any shoes you name in the caption." />

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Instagram account {handle && <span className="text-muted">@{handle}</span>}</h2>
            <p className="mt-1 text-xs text-muted">{st.detail}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill status={st.state} text={st.label} />
            {can(u.permissions, "jobs.run") && st.state !== "NOT_CONNECTED" && <ActionButton url="/api/admin/jobs/run" body={{ jobType: "INSTAGRAM_SYNC", inline: true }} label="Sync now" className="btn-dark btn-sm" done="Instagram synced" />}
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
          <div><dt className="text-muted">Schedule</dt><dd className="font-mono">{schedule ? `${schedule.cron}${schedule.enabled ? "" : " (off)"}` : DEFAULT_SCHEDULES.INSTAGRAM_SYNC.cron}</dd></div>
          <div><dt className="text-muted">Last successful sync</dt><dd>{st.lastOk ? timeAgo(st.lastOk.createdAt) : "never"}</dd></div>
          <div><dt className="text-muted">Posts on site</dt><dd>{posts.filter((p) => !p.hidden).length}</dd></div>
          <div><dt className="text-muted">Credentials</dt><dd className="font-mono">INSTAGRAM_ACCESS_TOKEN {st.state === "NOT_CONNECTED" ? <span className="text-bad">missing</span> : <span className="text-good">set</span>}</dd></div>
        </dl>
        {st.state === "NOT_CONNECTED" && (
          <ol className="mt-5 list-decimal space-y-1.5 rounded-2xl bg-accent-soft/50 p-4 pl-8 text-sm">
            <li>Switch the Instagram account to <b>Professional</b> (Business or Creator).</li>
            <li>At developers.facebook.com create a <b>Business</b> app and add <b>Instagram → API setup with Instagram login</b>.</li>
            <li>Add your Instagram account as a tester, then <b>Generate token</b> (permission: <code>instagram_business_basic</code>).</li>
            <li>Set <code>INSTAGRAM_ACCESS_TOKEN</code> (and optionally <code>INSTAGRAM_HANDLE</code>) in the server environment and restart / redeploy.</li>
            <li>Click <b>Sync now</b>. New posts then appear automatically every 30 minutes.</li>
          </ol>
        )}
        <p className="mt-4 text-xs text-muted">Tip: write the shoe's name in your caption (e.g. “Nike Pegasus 41” or #pegasus41) and the post appears on that shoe's page too. To also post to your Facebook Page, turn on Instagram → Settings → Accounts Center → Sharing across profiles → “Share to Facebook”. Tokens last about 60 days — refresh with <code>npm run instagram:refresh-token</code>.</p>
      </section>

      {posts.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {posts.map((p) => (
            <article key={p.id} className={`card overflow-hidden ${p.hidden ? "opacity-50" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.imageUrl ? <img src={p.imageUrl} alt="" className="aspect-square w-full object-cover" /> : <div className="flex aspect-square items-center justify-center bg-accent-soft text-xs text-muted">No image</div>}
              <div className="space-y-2 p-3 text-xs">
                <div className="flex items-center justify-between"><span className="text-muted">{timeAgo(p.postedAt)} · {p.mediaType.toLowerCase().replace("_album", "")}</span>{p.hidden && <Badge tone="neutral">Hidden</Badge>}</div>
                <p className="line-clamp-3">{p.caption ?? <span className="text-muted">No caption</span>}</p>
                {p.shoes.length > 0 && <p className="flex flex-wrap gap-1">{p.shoes.map((s) => <Link key={s.generationId} href={`/shoe/${s.generation.slug}`} className="rounded-full bg-accent-soft px-2 py-0.5 text-accent">{s.generation.name}</Link>)}</p>}
                <div className="flex gap-2 pt-1">
                  <a href={p.permalink} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">Open</a>
                  {publish && <ActionButton url={`/api/admin/social/${p.id}`} method="PATCH" body={{ hidden: !p.hidden }} label={p.hidden ? "Show on site" : "Hide from site"} done={p.hidden ? "Shown" : "Hidden"} />}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="card p-8 text-center text-sm text-muted">No Instagram posts synced yet.</p>
      )}
    </div>
  );
}
