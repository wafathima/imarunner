"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CompareButton } from "./compare-tray";
import { Modal } from "./modal";
import { useToast } from "./toast";
import { api, useApi } from "./use-api";
import { track } from "./tracker";
import { Icon } from "./icons";
import { useSession } from "./session";

export function TrackView({ id }: { id: string }) {
  useEffect(() => { track("shoe_view", {}, id); }, [id]);
  return null;
}

export function ShoeActions({ id, slug, name, sizes, currentPrice }: { id: string; slug: string; name: string; sizes: string[]; currentPrice: number | null }) {
  const session = useSession();
  const signedIn = !!session.user;
  const wish = session.wishlist.has(id);
  const [alertOpen, setAlertOpen] = useState(false);
  const [size, setSize] = useState("");
  const [target, setTarget] = useState(currentPrice ? String(Math.round(currentPrice * 0.9)) : "");
  const toast = useToast();
  const router = useRouter();
  const { pending, error, run } = useApi();
  const needLogin = () => router.push(`/login?next=/shoe/${slug}`);

  const toggleWish = async () => {
    if (!signedIn) return needLogin();
    const r = await run(() => (wish ? api(`/api/wishlist/${id}`, { method: "DELETE" }) : api("/api/wishlist", { body: { generationId: id } })));
    if (r !== undefined) { session.setWish(id, !wish); toast(wish ? "Removed from wishlist" : "Saved to wishlist", "good"); }
  };
  const createAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run(() => api("/api/price-alerts", { body: { generationId: id, targetPrice: Number(target), size: size || null } }));
    if (r !== undefined) { setAlertOpen(false); toast("Price alert created", "good"); }
  };
  const share = async () => {
    const url = location.href;
    try { if (navigator.share) await navigator.share({ title: name, url }); else { await navigator.clipboard.writeText(url); toast("Link copied", "good"); } } catch {}
  };

  return (
    <div className="flex flex-wrap gap-2">
      <CompareButton item={{ id, name, slug }} className="!px-4 !py-2 !text-sm" />
      <button onClick={toggleWish} disabled={pending} aria-pressed={wish} className={`chip !px-4 !py-2 !text-sm ${wish ? "chip-on" : ""}`}><Icon.Heart size={15} filled={wish} className={wish ? "text-accent" : ""} />{wish ? "Saved" : "Wishlist"}</button>
      <button onClick={() => (signedIn ? setAlertOpen(true) : needLogin())} className="chip !px-4 !py-2 !text-sm"><Icon.Bell size={15} /> Price alert</button>
      <button onClick={share} className="chip !px-4 !py-2 !text-sm"><Icon.Share size={15} /> Share</button>
      <Modal open={alertOpen} onClose={() => setAlertOpen(false)} title="Create a price alert">
        <form onSubmit={createAlert} className="space-y-4">
          <p className="text-sm text-muted">We'll notify you when a <b>verified</b> listing for {name} reaches your target price.</p>
          <div><label className="label" htmlFor="pa-target">Target price (₹)</label><input id="pa-target" className="input" inputMode="numeric" required value={target} onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))} /></div>
          <div>
            <label className="label" htmlFor="pa-size">Preferred size (optional)</label>
            <select id="pa-size" className="input" value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="">Any size</option>
              {(sizes.length ? sizes : ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "UK 12"]).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          {error && <p className="text-sm text-bad" role="alert">{error}</p>}
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setAlertOpen(false)} className="btn-ghost">Cancel</button><button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Create alert"}</button></div>
          <p className="text-xs text-muted">Manage alerts in <Link className="link" href="/profile#alerts">your profile</Link>.</p>
        </form>
      </Modal>
    </div>
  );
}
