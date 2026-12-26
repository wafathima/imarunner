"use client";
import { createPortal } from "react-dom";
import { useSession } from "./session";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Stars, Badge } from "./ui";
import { api, useApi } from "./use-api";
import { useToast } from "./toast";
import { Icon } from "./icons";
import { useConfirm } from "./confirm-dialog";
import { AuthorName } from "./author-name";
import { byMostHelpful, MEDIA_BONUS } from "@/lib/review-rank";

export interface MediaItem { id: string; kind: "PHOTO" | "VIDEO"; url: string | null; youtubeId: string | null; caption: string | null; width: number | null; height: number | null }

export interface ReviewView {
  id: string; overall: number; title: string; body: string; author: string; createdAt: string; verifiedPurchase: boolean; helpfulCount: number;
  runningExperience: string | null; weeklyKm: number | null; dateOfUse: string | null; kmUsed: number | null; ratings: Record<string, number>;
  sizing?: string | null; commentCount?: number; media?: MediaItem[];
  /** Public runner profile handle — present only when the author opted in. */
  authorHandle?: string | null;
}

const ASPECTS = ["comfort", "fit", "cushioning", "grip", "durability", "breathability", "performance"] as const;
const MAX_PHOTOS = 6;
const MAX_VIDEOS = 2;
const SIZING: Record<string, string> = { small: "Runs small", true: "True to size", large: "Runs large" };

const ytThumb = (id: string, q: "mq" | "hq" = "hq") => `https://i.ytimg.com/vi/${id}/${q}default.jpg`;
const ChatIcon = ({ size = 14 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12Z" /></svg>;
const PlayBadge = ({ big }: { big?: boolean }) => <span aria-hidden className={`grid place-items-center rounded-full bg-white/95 text-[#0284c7] shadow-lg ${big ? "h-16 w-16" : "h-9 w-9"}`}><svg width={big ? 26 : 14} height={big ? 26 : 14} viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg></span>;

/* ───────────────────────── Media: lightbox + video ───────────────────────── */

/** Accessible lightbox for runner photos and videos: arrows/Esc on keyboard, swipe-free buttons on touch, focus returned on close. */
export function Lightbox({ items, start, onClose, label }: { items: (MediaItem & { author?: string })[]; start: number; onClose: () => void; label: string }) {
  const [i, setI] = useState(start);
  const ref = useRef<HTMLDivElement>(null);
  const m = items[i];
  const go = useCallback((d: number) => setI((x) => (x + d + items.length) % items.length), [items.length]);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; prev?.focus(); };
  }, [go, onClose]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!m || !mounted) return null;
  return createPortal(
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[90] flex flex-col bg-[#04111f]/90 p-3 outline-none backdrop-blur-sm sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex items-center justify-between text-sm text-white/80">
        <span>{i + 1} / {items.length}{m.author ? ` · from ${m.author}’s review` : ""}</span>
        <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close"><Icon.X /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center py-3" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        {m.kind === "PHOTO"
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={m.url!} alt={m.caption || "Runner photo"} className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl" />
          : <div className="aspect-video w-full max-w-4xl overflow-hidden rounded-2xl bg-black shadow-2xl"><iframe src={`https://www.youtube-nocookie.com/embed/${m.youtubeId}?autoplay=1&rel=0`} title={m.caption || "Runner video"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" /></div>}
        {items.length > 1 && <>
          <button onClick={() => go(-1)} className="absolute left-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:left-2" aria-label="Previous"><Icon.Arrow className="rotate-180" /></button>
          <button onClick={() => go(1)} className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:right-2" aria-label="Next"><Icon.Arrow /></button>
        </>}
      </div>
      {m.caption && <p className="text-center text-sm text-white/85">{m.caption}</p>}
    </div>,
    document.body,
  );
}

function MediaGrid({ media, title }: { media: MediaItem[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!media.length) return null;
  const shown = media.slice(0, 4);
  return (
    <>
      <ul className="mt-4 grid grid-cols-4 gap-2 sm:max-w-md" aria-label="Photos and videos from this review">
        {shown.map((m, i) => (
          <li key={m.id}>
            <button onClick={() => setOpen(i)} className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-elevated ring-accent-bright/50 focus-visible:ring-2" aria-label={m.kind === "PHOTO" ? `Open photo ${i + 1}` : `Play video ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.kind === "PHOTO" ? m.url! : ytThumb(m.youtubeId!, "mq")} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
              {m.kind === "VIDEO" && <span className="absolute inset-0 grid place-items-center bg-black/20"><PlayBadge /></span>}
              {i === 3 && media.length > 4 && <span className="absolute inset-0 grid place-items-center bg-[#04111f]/60 text-lg font-bold text-white">+{media.length - 4}</span>}
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox items={media} start={open} onClose={() => setOpen(null)} label={`Media from the review “${title}”`} />}
    </>
  );
}

/** "Runner photos & videos" strip on a shoe page — only real, approved review media. */
export function CommunityMedia({ items, shoeName }: { items: (MediaItem & { reviewId: string; author: string })[]; shoeName: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const photos = items.filter((m) => m.kind === "PHOTO").length;
  const videos = items.length - photos;
  return (
    <div className="mb-6">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold">Runner photos & videos</h3>
        <p className="text-xs text-muted">{[photos && `${photos} photo${photos > 1 ? "s" : ""}`, videos && `${videos} video${videos > 1 ? "s" : ""}`].filter(Boolean).join(" · ")} from reviews</p>
      </div>
      <ul className="no-scrollbar -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
        {items.map((m, i) => (
          <li key={m.id} className="shrink-0 snap-start">
            <button onClick={() => setOpen(i)} className="group relative block h-28 w-28 overflow-hidden rounded-2xl bg-elevated sm:h-32 sm:w-32" aria-label={`${m.kind === "PHOTO" ? "Photo" : "Video"} from ${m.author}’s review`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.kind === "PHOTO" ? m.url! : ytThumb(m.youtubeId!, "mq")} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              {m.kind === "VIDEO" && <span className="absolute inset-0 grid place-items-center bg-black/20"><PlayBadge /></span>}
              <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-4 text-left text-[11px] font-medium text-white">{m.author}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} label={`Runner photos and videos of the ${shoeName}`} />}
    </div>
  );
}

/* ───────────────────────── Report dialog ───────────────────────── */

const REPORT_REASONS: [string, string][] = [
  ["spam", "Spam or advertising"],
  ["offensive", "Offensive or abusive"],
  ["fake", "Fake or misleading"],
  ["off_topic", "Not about this shoe"],
  ["personal_info", "Personal information"],
  ["other", "Other"],
];

/** Accessible report modal: portals to <body>, traps focus, Esc closes, focus returns to the trigger. */
export function ReportDialog({ what, onClose, onSubmit }: { what: "review" | "comment"; onClose: () => void; onSubmit: (reason: string, details: string) => Promise<boolean> }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [pending, setPending] = useState(false);
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const titleId = `report-title-${what}`;
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!mounted) return;
    const prev = document.activeElement as HTMLElement | null;
    const box = ref.current;
    box?.querySelector<HTMLElement>("input,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !box) return;
      const els = Array.from(box.querySelectorAll<HTMLElement>("input:not([disabled]),textarea,button:not([disabled])"));
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; prev?.focus(); };
  }, [mounted, onClose]);
  if (!mounted) return null;
  const needDetails = reason === "other" && details.trim().length < 3;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || needDetails) return;
    setPending(true);
    const done = await onSubmit(reason, details.trim());
    setPending(false);
    if (done) onClose();
  };
  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center bg-[#04111f]/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className="card w-full max-w-md p-5 shadow-lift sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="font-display text-xl font-bold">Report this {what}</h2>
            <p className="mt-1 text-sm text-muted">Tell our moderators what’s wrong. Reports are private.</p>
          </div>
          <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-elevated hover:text-ink" aria-label="Close"><Icon.X size={16} /></button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <fieldset>
            <legend className="sr-only">Reason</legend>
            <div className="grid gap-2">
              {REPORT_REASONS.map(([v, l]) => (
                <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${reason === v ? "border-accent bg-accent-soft text-ink" : "border-line hover:border-accent/50"}`}>
                  <input type="radio" name={`report-reason-${what}`} value={v} checked={reason === v} onChange={() => setReason(v)} className="accent-[#0284c7]" />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`report-details-${what}`} className="label">Details <span className="font-normal text-muted">{reason === "other" ? "(required)" : "(optional)"}</span></label>
            <textarea id={`report-details-${what}`} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} rows={3} className="input resize-y text-sm" placeholder="Anything that helps a moderator decide" />
            <p className="mt-1 text-right text-[11px] text-muted">{details.length}/500</p>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-ghost btn-sm">Cancel</button>
            <button disabled={!reason || needDetails || pending} className="btn-primary btn-sm">{pending ? "Sending…" : "Send report"}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/* ───────────────────────── Comments ───────────────────────── */

interface CommentView { id: string; parentId: string | null; body: string; author: string; createdAt: string; likeCount: number; mine: boolean; liked: boolean; isReviewAuthor: boolean; replies: CommentView[] }

function CommentBox({ onSubmit, placeholder, autoFocus, onCancel }: { onSubmit: (body: string) => Promise<boolean>; placeholder: string; autoFocus?: boolean; onCancel?: () => void }) {
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={async (e) => { e.preventDefault(); if (body.trim().length < 2) return; setPending(true); if (await onSubmit(body)) setBody(""); setPending(false); }}>
      <label className="sr-only" htmlFor={`cb-${placeholder}`}>{placeholder}</label>
      <textarea id={`cb-${placeholder}`} autoFocus={autoFocus} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={2} placeholder={placeholder} className="input min-h-[44px] flex-1 resize-y text-sm" />
      <div className="flex gap-2">
        {onCancel && <button type="button" onClick={onCancel} className="btn-ghost btn-sm">Cancel</button>}
        <button disabled={pending || body.trim().length < 2} className="btn-primary btn-sm">{pending ? "Posting…" : "Post"}</button>
      </div>
    </form>
  );
}

function CommentItem({ c, onReply, onChanged, canAct, isReply }: { c: CommentView; onReply?: (c: CommentView) => void; onChanged: () => void; canAct: boolean; isReply?: boolean }) {
  const toast = useToast();
  const [liked, setLiked] = useState(c.liked);
  const [likes, setLikes] = useState(c.likeCount);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const like = async () => {
    if (!canAct) return toast("Sign in to like comments", "bad");
    const next = !liked; setLiked(next); setLikes((n) => n + (next ? 1 : -1));
    try { const d = await api<{ liked: boolean; likeCount: number }>(`/api/comments/${c.id}/like`, { body: { liked: next } }); setLiked(d.liked); setLikes(d.likeCount); }
    catch (e) { setLiked(!next); setLikes((n) => n + (next ? -1 : 1)); toast((e as Error).message, "bad"); }
  };
  const report = () => { if (!canAct) return toast("Sign in to report", "bad"); setReporting(true); };
  const sendReport = async (reason: string, details: string) => {
    try { const d = await api<{ hidden: boolean }>(`/api/comments/${c.id}/report`, { body: { reason, details } }); toast("Thanks — our moderators will take a look", "good"); setReported(true); if (d.hidden) onChanged(); return true; }
    catch (e) { toast((e as Error).message, "bad"); return false; }
  };
  const [confirmDialog, askConfirm] = useConfirm();
  const remove = async () => {
    if (!(await askConfirm({ title: "Delete your comment?", body: c.replies?.length ? "Replies to it will be removed too." : "This can’t be undone.", confirmLabel: "Delete comment", destructive: true }))) return;
    try { await api(`/api/comments/${c.id}`, { method: "DELETE" }); onChanged(); } catch (e) { toast((e as Error).message, "bad"); }
  };
  return (
    <div className={isReply ? "border-l-2 border-accent-soft pl-3" : ""}>
      <p className="text-xs text-muted"><span className="font-semibold text-ink">{c.author}</span>{c.isReviewAuthor && <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent">Reviewer</span>} · {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
      <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink/90">{c.body}</p>
      <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
        <button onClick={like} disabled={c.mine} aria-pressed={liked} className={`inline-flex items-center gap-1 py-1 ${liked ? "text-accent" : "hover:text-accent"} disabled:opacity-50`}><Icon.Heart size={12} filled={liked} /> {likes > 0 ? likes : "Like"}</button>
        {onReply && <button onClick={() => onReply(c)} className="py-1 hover:text-accent">Reply</button>}
        {c.mine ? <button onClick={remove} className="py-1 hover:text-bad">Delete</button> : <button onClick={report} disabled={reported} className="py-1 hover:text-bad disabled:opacity-60">{reported ? "Reported" : "Report"}</button>}
      </div>
      {reporting && <ReportDialog what="comment" onClose={() => setReporting(false)} onSubmit={sendReport} />}
      {confirmDialog}
    </div>
  );
}

function CommentThread({ reviewId, onCount }: { reviewId: string; onCount: (n: number) => void }) {
  const session = useSession();
  const signedIn = !!session.user;
  const toast = useToast();
  const [items, setItems] = useState<CommentView[] | null>(null);
  const [replyTo, setReplyTo] = useState<CommentView | null>(null);
  const load = useCallback(async () => {
    try {
      const d = await api<CommentView[]>(`/api/reviews/${reviewId}/comments`);
      setItems(d); onCount(d.reduce((n, c) => n + 1 + c.replies.length, 0));
    } catch (e) { setItems([]); toast((e as Error).message, "bad"); }
  }, [reviewId, onCount, toast]);
  useEffect(() => { load(); }, [load]);
  const post = async (body: string, parentId?: string) => {
    try { await api(`/api/reviews/${reviewId}/comments`, { body: { body, parentId: parentId ?? null } }); setReplyTo(null); await load(); return true; }
    catch (e) { toast((e as Error).message, "bad"); return false; }
  };
  return (
    <div className="mt-4 space-y-4 rounded-2xl bg-elevated/60 p-4">
      {items === null ? <p className="text-sm text-muted">Loading comments…</p> : items.length === 0 ? <p className="text-sm text-muted">No comments yet. Ask the reviewer about fit, sizing or mileage.</p> : (
        <ul className="space-y-4">
          {items.map((c) => (
            <li key={c.id} className="space-y-3">
              <CommentItem c={c} canAct={signedIn} onReply={setReplyTo} onChanged={load} />
              {c.replies.length > 0 && <ul className="ml-3 space-y-3">{c.replies.map((r) => <li key={r.id}><CommentItem c={r} canAct={signedIn} onReply={() => setReplyTo(c)} onChanged={load} isReply /></li>)}</ul>}
              {replyTo?.id === c.id && <div className="ml-3"><CommentBox autoFocus placeholder={`Reply to ${c.author}`} onSubmit={(b) => post(b, c.id)} onCancel={() => setReplyTo(null)} /></div>}
            </li>
          ))}
        </ul>
      )}
      {signedIn ? <CommentBox placeholder="Add a comment" onSubmit={(b) => post(b)} /> : <p className="text-sm"><Link href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? location.pathname + "#review-" + reviewId : "/")}`} className="link">Sign in</Link> to comment.</p>}
      <p className="text-[11px] text-muted">Be kind and on topic. Links aren’t allowed in comments.</p>
    </div>
  );
}

/* ───────────────────────── Review card & list ───────────────────────── */

/** Live numbers from /api/reviews/stats (the page HTML is cached, these aren't). `mine` = the viewer wrote it. */
export interface ReviewStat { id: string; helpfulCount: number; commentCount: number; liked: boolean; mine: boolean }

export function ReviewCard({ r, stat }: { r: ReviewView; stat?: ReviewStat }) {
  const signedIn = !!useSession().user;
  const [helpful, setHelpful] = useState(r.helpfulCount);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState(r.commentCount ?? 0);
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const [mode, setMode] = useState<"view" | "edit" | "edited" | "deleted">("view");
  const busy = useRef(false); // don't let a late stats response overwrite an in-flight like
  const toast = useToast();
  useEffect(() => {
    if (!stat || busy.current) return;
    setHelpful(stat.helpfulCount); setComments(stat.commentCount); setLiked(stat.liked);
  }, [stat]);
  useEffect(() => { if (typeof window !== "undefined" && location.hash === `#review-${r.id}`) setOpen(true); }, [r.id]);
  const mine = !!stat?.mine && signedIn;
  const like = async () => {
    if (!signedIn) return toast("Sign in to like reviews", "bad");
    if (mine) return toast("You can't like your own review", "bad");
    const next = !liked; busy.current = true; setLiked(next); setHelpful((n) => n + (next ? 1 : -1));
    try { const d = await api<{ liked: boolean; helpfulCount: number }>(`/api/reviews/${r.id}/like`, { body: { liked: next } }); setLiked(d.liked); setHelpful(d.helpfulCount); }
    catch (e) { setLiked(!next); setHelpful((n) => n + (next ? -1 : 1)); toast((e as Error).message, "bad"); }
    finally { busy.current = false; }
  };
  const report = () => { if (!signedIn) return toast("Sign in to report", "bad"); setReporting(true); };
  const sendReport = async (reason: string, details: string) => {
    try { await api(`/api/reviews/${r.id}/report`, { body: { reason, details } }); toast("Thanks — our moderators will take a look", "good"); setReported(true); return true; }
    catch (e) { toast((e as Error).message, "bad"); return false; }
  };
  const [confirmDialog, askConfirm] = useConfirm();
  const remove = async () => {
    if (!(await askConfirm({ title: "Delete your review?", body: "Its photos, videos, likes and comments will be removed too. This can’t be undone.", confirmLabel: "Delete review", destructive: true }))) return;
    try { await api(`/api/reviews/${r.id}`, { method: "DELETE" }); setMode("deleted"); toast("Your review was deleted", "good"); } catch (e) { toast((e as Error).message, "bad"); }
  };
  const onCount = useCallback((n: number) => setComments(n), []);
  if (mode === "deleted") return null;
  if (mode === "edited") return <div id={`review-${r.id}`} className="card scroll-mt-24 border-accent/30 p-5 text-sm"><p className="font-semibold">Thanks — your edited review is awaiting moderation.</p><p className="mt-1 text-muted">It’s hidden from this page until a moderator approves it again. <Link href="/my-reviews" className="link">My reviews</Link></p></div>;
  if (mode === "edit") return <div id={`review-${r.id}`} className="scroll-mt-24"><OwnReviewEditor reviewId={r.id} onCancel={() => setMode("view")} onSaved={() => setMode("edited")} /></div>;
  return (
    <article id={`review-${r.id}`} className="card scroll-mt-24 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stars value={r.overall} />
        <div className="flex flex-wrap gap-1.5">{mine && <Badge tone="good">Your review</Badge>}{r.verifiedPurchase && <Badge tone="good"><Icon.Check size={11} /> Verified purchase</Badge>}{r.sizing && SIZING[r.sizing] && <Badge>{SIZING[r.sizing]}</Badge>}<Badge>User review</Badge></div>
      </div>
      <h4 className="mt-3 font-semibold">{r.title}</h4>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink/85">{r.body}</p>
      <MediaGrid media={r.media ?? []} title={r.title} />
      {Object.keys(r.ratings).length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
          {Object.entries(r.ratings).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="capitalize text-muted">{k}</dt><dd className="font-semibold">{v}/5</dd></div>)}
        </dl>
      )}
      <p className="mt-4 text-xs text-muted"><AuthorName author={r.author} authorHandle={r.authorHandle} /> · {new Date(r.createdAt).toLocaleDateString("en-IN")}{r.runningExperience ? ` · ${r.runningExperience}` : ""}{r.weeklyKm ? ` · ${r.weeklyKm} km/week` : ""}{r.kmUsed ? ` · ${r.kmUsed} km in these shoes` : ""}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs">
        <button onClick={like} disabled={mine} aria-pressed={liked} title={mine ? "You can't like your own review" : undefined} className={`chip !py-1.5 disabled:opacity-60 ${liked ? "chip-on" : ""}`}><Icon.Heart size={13} filled={liked} /> Helpful{helpful > 0 ? ` · ${helpful}` : ""}</button>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`chip !py-1.5 ${open ? "chip-on" : ""}`}><ChatIcon size={13} /> {comments > 0 ? `${comments} comment${comments > 1 ? "s" : ""}` : "Comment"}</button>
        {mine ? (
          <span className="ml-auto flex gap-3"><button onClick={() => setMode("edit")} className="py-1.5 font-semibold text-accent hover:underline">Edit</button><button onClick={remove} className="py-1.5 text-muted hover:text-bad">Delete</button></span>
        ) : (
          <button onClick={report} disabled={reported} className="ml-auto py-1.5 text-muted hover:text-bad disabled:opacity-60">{reported ? "Reported" : "Report"}</button>
        )}
      </div>
      {open && <CommentThread reviewId={r.id} onCount={onCount} />}
      {reporting && <ReportDialog what="review" onClose={() => setReporting(false)} onSubmit={sendReport} />}
      {confirmDialog}
    </article>
  );
}

export function ReviewList({ reviews }: { reviews: ReviewView[] }) {
  const { user } = useSession();
  const [sort, setSort] = useState("helpful");
  const [minStars, setMinStars] = useState(0);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [withMedia, setWithMedia] = useState(false);
  const [stats, setStats] = useState<Map<string, ReviewStat>>(new Map());
  const ids = useMemo(() => reviews.slice(0, 100).map((r) => r.id).join(","), [reviews]);
  // One uncached request per page (and again when the viewer signs in/out) for live counts + liked/mine flags.
  useEffect(() => {
    if (!ids) return;
    let live = true;
    fetch(`/api/reviews/stats?ids=${ids}`, { credentials: "same-origin", cache: "no-store" }).then((r) => r.json())
      .then((d: { ok: boolean; data: ReviewStat[] }) => { if (live && d.ok) setStats(new Map(d.data.map((x) => [x.id, x]))); }).catch(() => undefined);
    return () => { live = false; };
  }, [ids, user?.name, !!user]);
  const helpfulOf = useCallback((r: ReviewView) => stats.get(r.id)?.helpfulCount ?? r.helpfulCount, [stats]);
  const shown = useMemo(() => {
    const r = reviews.filter((x) => x.overall >= minStars && (!verifiedOnly || x.verifiedPurchase) && (!withMedia || (x.media?.length ?? 0) > 0));
    return r.sort((a, b) => sort === "newest" ? b.createdAt.localeCompare(a.createdAt) : sort === "highest" ? b.overall - a.overall : sort === "lowest" ? a.overall - b.overall : byMostHelpful(helpfulOf)(a, b));
  }, [reviews, sort, minStars, verifiedOnly, withMedia, helpfulOf]);
  if (!reviews.length) return null;
  const anyMedia = reviews.some((r) => (r.media?.length ?? 0) > 0);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto py-1.5" aria-label="Sort reviews"><option value="helpful">Most helpful</option><option value="newest">Newest</option><option value="highest">Highest rated</option><option value="lowest">Lowest rated</option></select>
        <select value={minStars} onChange={(e) => setMinStars(Number(e.target.value))} className="input w-auto py-1.5" aria-label="Filter by rating"><option value={0}>All ratings</option>{[5, 4, 3, 2].map((n) => <option key={n} value={n}>{n}★ & up</option>)}</select>
        <label className="chip cursor-pointer"><input type="checkbox" className="mr-1" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />Verified purchases</label>
        {anyMedia && <label className="chip cursor-pointer"><input type="checkbox" className="mr-1" checked={withMedia} onChange={(e) => setWithMedia(e.target.checked)} />With photos or videos</label>}
      </div>
      {sort === "helpful" && anyMedia && <p className="-mt-2 mb-4 text-xs text-muted" title={`Score = helpful likes, plus ${MEDIA_BONUS} for reviews with photos or videos. Sponsorship never affects order.`}>Reviews with photos or videos are shown first.</p>}
      <div className="grid gap-4">{shown.map((r) => <ReviewCard key={r.id} r={r} stat={stats.get(r.id)} />)}</div>
    </div>
  );
}

/* ───────────────────────── Review form ───────────────────────── */

function StarInput({ value, onChange, name }: { value: number; onChange: (n: number) => void; name: string }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label={name}>
      {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className={`text-xl leading-none transition ${n <= value ? "text-ink" : "text-line hover:text-muted"}`}>★</button>)}
    </div>
  );
}

type Upload = { key: string; preview: string; progress: number; url?: string; width?: number | null; height?: number | null; error?: string; existing?: boolean };

function uploadPhoto(file: File, onProgress: (p: number) => void): Promise<{ url: string; width: number | null; height: number | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData(); fd.append("file", file);
    xhr.open("POST", "/api/uploads/review-photo");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const j = JSON.parse(xhr.responseText);
        if (xhr.status < 300 && j.ok) resolve(j.data); else reject(new Error(j.error?.message ?? "Upload failed"));
      } catch { reject(new Error(`Upload failed (HTTP ${xhr.status})`)); }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    xhr.send(fd);
  });
}

const youtubeIdClient = (url: string) => {
  try {
    const u = new URL(url.trim()); const host = u.hostname.replace(/^www\.|^m\./, "");
    const id = host === "youtu.be" ? u.pathname.slice(1) : host === "youtube.com" ? u.searchParams.get("v") ?? u.pathname.match(/\/(?:shorts|embed|live)\/([^/?]+)/)?.[1] ?? null : null;
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
};

function PhotoPicker({ uploads, setUploads }: { uploads: Upload[]; setUploads: React.Dispatch<React.SetStateAction<Upload[]>> }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const add = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTOS - uploads.length;
    const list = Array.from(files).slice(0, room);
    if (files.length > room) toast(`You can add up to ${MAX_PHOTOS} photos`, "bad");
    for (const f of list) {
      if (!/^image\/(jpeg|png|webp|avif)$/.test(f.type)) { toast(`${f.name}: use a JPEG, PNG, WebP or AVIF photo`, "bad"); continue; }
      if (f.size > 5 * 1024 * 1024) { toast(`${f.name} is over 5 MB`, "bad"); continue; }
      const key = `${f.name}-${f.size}-${Math.random().toString(36).slice(2)}`;
      setUploads((u) => [...u, { key, preview: URL.createObjectURL(f), progress: 0 }]);
      uploadPhoto(f, (p) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, progress: p } : x))))
        .then((d) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, progress: 100, url: d.url, width: d.width, height: d.height } : x))))
        .catch((e) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, error: (e as Error).message } : x))));
    }
  };
  return (
    <div>
      <p className="label">Photos of your shoes <span className="font-normal text-muted">(optional, up to {MAX_PHOTOS})</span></p>
      <div className="flex flex-wrap gap-2">
        {uploads.map((u) => (
          <div key={u.key} className="relative h-20 w-20 overflow-hidden rounded-xl bg-elevated">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u.preview} alt="Selected photo" className={`h-full w-full object-cover ${u.url ? "" : "opacity-60"}`} />
            {!u.url && !u.error && <span className="absolute inset-x-1.5 bottom-1.5 h-1.5 overflow-hidden rounded-full bg-white/70"><span className="block h-full bg-accent transition-all" style={{ width: `${u.progress}%` }} /></span>}
            {u.error && <span className="absolute inset-0 grid place-items-center bg-bad/70 p-1 text-center text-[10px] font-semibold leading-tight text-white" title={u.error}>Failed</span>}
            <button type="button" onClick={() => { if (!u.existing) URL.revokeObjectURL(u.preview); setUploads((x) => x.filter((y) => y.key !== u.key)); }} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white" aria-label="Remove photo"><Icon.X size={12} /></button>
          </div>
        ))}
        {uploads.length < MAX_PHOTOS && (
          <button type="button" onClick={() => input.current?.click()} className="grid h-20 w-20 place-items-center rounded-xl border-2 border-dashed border-accent/40 text-accent transition hover:bg-accent-soft" aria-label="Add photos">
            <span className="flex flex-col items-center text-[11px] font-semibold"><Icon.Image size={20} />Add</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" tabIndex={-1} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <p className="mt-1.5 text-[11px] text-muted">Your own photos only. We remove location data from every photo.</p>
    </div>
  );
}

function VideoLinks({ videos, setVideos }: { videos: string[]; setVideos: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const add = () => {
    const id = youtubeIdClient(draft);
    if (!id) return setErr("Paste a YouTube or YouTube Shorts link");
    if (videos.some((v) => youtubeIdClient(v) === id)) return setErr("You’ve already added this video");
    setVideos([...videos, draft.trim()]); setDraft(""); setErr(null);
  };
  return (
    <div>
      <label className="label" htmlFor="rv-video">Video <span className="font-normal text-muted">(optional, up to {MAX_VIDEOS})</span></label>
      <div className="flex flex-wrap gap-2">
        {videos.map((v) => { const id = youtubeIdClient(v)!; return (
          <div key={id} className="relative h-20 w-32 overflow-hidden rounded-xl bg-elevated">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ytThumb(id, "mq")} alt="Video preview" className="h-full w-full object-cover" />
            <span className="absolute inset-0 grid place-items-center"><PlayBadge /></span>
            <button type="button" onClick={() => setVideos(videos.filter((x) => x !== v))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white" aria-label="Remove video"><Icon.X size={12} /></button>
          </div>
        ); })}
      </div>
      {videos.length < MAX_VIDEOS && (
        <div className="mt-2 flex gap-2">
          <input id="rv-video" className="input flex-1" inputMode="url" placeholder="Paste a YouTube or YouTube Shorts link" value={draft} onChange={(e) => { setDraft(e.target.value); setErr(null); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
          <button type="button" onClick={add} disabled={!draft.trim()} className="btn-ghost btn-sm shrink-0">Add video</button>
        </div>
      )}
      {err && <p className="mt-1 text-xs text-bad" role="alert">{err}</p>}
      <p className="mt-1.5 text-[11px] text-muted">Upload your run or unboxing to YouTube (it can be unlisted), then paste the link here.</p>
    </div>
  );
}

export interface ReviewDraft {
  overall: number; ratings: Record<string, number>; title: string; body: string; runningExperience: string | null; weeklyKm: number | null;
  dateOfUse: string | null; kmUsed: number | null; sizing: string | null; media: MediaItem[];
}
type ReviewPayload = Record<string, unknown>;

/** The review form, used both to write a new review and to edit your own. */
function ReviewEditor({ initial, submitLabel, pendingLabel, note, onSubmit, onCancel }: {
  initial?: ReviewDraft; submitLabel: string; pendingLabel: string; note: React.ReactNode;
  onSubmit: (payload: ReviewPayload) => Promise<unknown>; onCancel?: () => void;
}) {
  const [overall, setOverall] = useState(initial?.overall ?? 0);
  const [ratings, setRatings] = useState<Record<string, number>>(initial?.ratings ?? {});
  const [f, setF] = useState({
    title: initial?.title ?? "", body: initial?.body ?? "", runningExperience: initial?.runningExperience ?? "", weeklyKm: initial?.weeklyKm != null ? String(initial.weeklyKm) : "",
    dateOfUse: initial?.dateOfUse ?? "", kmUsed: initial?.kmUsed != null ? String(initial.kmUsed) : "", sizing: initial?.sizing ?? "",
  });
  const [uploads, setUploads] = useState<Upload[]>(() => (initial?.media ?? []).filter((m) => m.kind === "PHOTO" && m.url).map((m) => ({ key: m.id, preview: m.url!, progress: 100, url: m.url!, width: m.width, height: m.height, existing: true })));
  const [videos, setVideos] = useState<string[]>(() => (initial?.media ?? []).filter((m) => m.kind === "VIDEO" && m.youtubeId).map((m) => `https://youtu.be/${m.youtubeId}`));
  const { pending, error, setError, run } = useApi();
  const uploading = uploads.some((u) => !u.url && !u.error);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return setError("Please wait for your photos to finish uploading");
    const photos = uploads.filter((u) => u.url).map((u) => ({ url: u.url!, width: u.width ?? null, height: u.height ?? null }));
    await run(() => onSubmit({ overall, ratings, title: f.title, body: f.body, runningExperience: f.runningExperience || null, weeklyKm: f.weeklyKm ? Number(f.weeklyKm) : null, dateOfUse: f.dateOfUse || null, kmUsed: f.kmUsed ? Number(f.kmUsed) : null, sizing: f.sizing || null, photos, videos }));
  };
  return (
    <form onSubmit={submit} className="card space-y-5 p-5">
      <div><p className="label">Overall rating</p><StarInput value={overall} onChange={setOverall} name="Overall rating" /></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ASPECTS.map((a) => <div key={a}><p className="label capitalize">{a}</p><StarInput value={ratings[a] ?? 0} onChange={(n) => setRatings((r) => ({ ...r, [a]: n }))} name={a} /></div>)}
      </div>
      <div><p className="label">How does it fit compared with your usual size?</p><div className="flex flex-wrap gap-2">{[["small", "Runs small"], ["true", "True to size"], ["large", "Runs large"]].map(([v, l]) => <button key={v} type="button" aria-pressed={f.sizing === v} onClick={() => setF({ ...f, sizing: f.sizing === v ? "" : v })} className={`chip !px-4 !py-2 ${f.sizing === v ? "chip-on" : ""}`}>{l}</button>)}</div></div>
      <div><label className="label" htmlFor="rv-title">Headline</label><input id="rv-title" className="input" required minLength={4} maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
      <div><label className="label" htmlFor="rv-body">Your review</label><textarea id="rv-body" className="input min-h-32" required minLength={40} maxLength={5000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="How did they fit? What runs did you use them for? How have they held up?" /></div>
      <div className="grid gap-5 lg:grid-cols-2">
        <PhotoPicker uploads={uploads} setUploads={setUploads} />
        <VideoLinks videos={videos} setVideos={setVideos} />
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <div><label className="label" htmlFor="rv-exp">Experience</label><select id="rv-exp" className="input" value={f.runningExperience} onChange={(e) => setF({ ...f, runningExperience: e.target.value })}><option value="">—</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Competitive</option></select></div>
        <div><label className="label" htmlFor="rv-km">Weekly km</label><input id="rv-km" className="input" inputMode="numeric" value={f.weeklyKm} onChange={(e) => setF({ ...f, weeklyKm: e.target.value.replace(/\D/g, "") })} /></div>
        <div><label className="label" htmlFor="rv-date">Using since</label><input id="rv-date" type="date" className="input" value={f.dateOfUse} onChange={(e) => setF({ ...f, dateOfUse: e.target.value })} /></div>
        <div><label className="label" htmlFor="rv-used">Km in shoes</label><input id="rv-used" className="input" inputMode="numeric" value={f.kmUsed} onChange={(e) => setF({ ...f, kmUsed: e.target.value.replace(/\D/g, "") })} /></div>
      </div>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-muted">{note}</div>
        <div className="flex shrink-0 gap-2">
          {onCancel && <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>}
          <button disabled={pending || !overall || uploading} className="btn-primary">{pending ? pendingLabel : uploading ? "Uploading photos…" : submitLabel}</button>
        </div>
      </div>
    </form>
  );
}

/** Loads your own review and lets you edit it. Saving sends it back to moderation. */
export function OwnReviewEditor({ reviewId, onCancel, onSaved }: { reviewId: string; onCancel: () => void; onSaved: () => void }) {
  const [draft, setDraft] = useState<(ReviewDraft & { status: string }) | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<ReviewDraft & { status: string }>(`/api/reviews/${reviewId}`).then(setDraft).catch((e) => setErr((e as Error).message)); }, [reviewId]);
  if (err) return <div className="card p-5 text-sm"><p className="text-bad" role="alert">{err}</p><button onClick={onCancel} className="btn-ghost btn-sm mt-3">Back</button></div>;
  if (!draft) return <div className="card p-5 text-sm text-muted" aria-busy="true">Loading your review…</div>;
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-warn/30 bg-warn/10 p-4 text-sm" role="note">
        <p className="font-semibold">Editing sends your review back to moderation.</p>
        <p className="mt-0.5 text-ink/80">{draft.status === "APPROVED" ? "It will be hidden from public pages until a moderator approves it again. Likes and comments are kept." : "It stays hidden until a moderator approves it."}</p>
      </div>
      <ReviewEditor initial={draft} submitLabel="Save & resubmit" pendingLabel="Saving…" onCancel={onCancel}
        note="Removed photos and videos are deleted. The verified-purchase badge is shown only when a purchase is verified."
        onSubmit={async (payload) => { await api(`/api/reviews/${reviewId}`, { method: "PATCH", body: payload }); onSaved(); }} />
    </div>
  );
}

export function ReviewForm({ generationId, slug }: { generationId: string; slug: string }) {
  const session = useSession();
  const signedIn = !!session.user;
  const alreadyReviewed = session.reviewed.has(generationId);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  if (!signedIn) return <Link href={`/login?next=/shoe/${slug}%23reviews`} className="btn-dark">Sign in to write a review</Link>;
  if (alreadyReviewed || done) return <p className="text-sm text-muted">{done ? "Thanks! Your review is awaiting moderation." : "You've already reviewed this shoe."} <Link href="/my-reviews" className="link">My reviews</Link></p>;
  if (!open) return <button onClick={() => setOpen(true)} className="btn-dark">Write a review</button>;
  return (
    <ReviewEditor submitLabel="Submit review" pendingLabel="Submitting…" onCancel={() => setOpen(false)}
      note="Reviews, photos and videos are moderated before publishing. The verified-purchase badge is shown only when a purchase is verified."
      onSubmit={async (payload) => { await api(`/api/products/${generationId}/reviews`, { body: payload }); setDone(true); session.markReviewed(generationId); }} />
  );
}
