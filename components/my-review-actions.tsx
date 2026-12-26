"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OwnReviewEditor } from "./reviews";
import { api } from "./use-api";
import { useToast } from "./toast";
import { useConfirm } from "./confirm-dialog";

/** Edit / delete buttons for a review on the "My reviews" page. Editing opens the full form inline. */
export function MyReviewActions({ reviewId, children }: { reviewId: string; children: React.ReactNode }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const [confirmDialog, askConfirm] = useConfirm();
  const remove = async () => {
    if (!(await askConfirm({ title: "Delete this review?", body: "Its photos, videos, likes and comments will be removed too. This can’t be undone.", confirmLabel: "Delete review", destructive: true }))) return;
    setBusy(true);
    try { await api(`/api/reviews/${reviewId}`, { method: "DELETE" }); toast("Review deleted", "good"); router.refresh(); }
    catch (e) { toast((e as Error).message, "bad"); setBusy(false); }
  };
  if (editing) return <OwnReviewEditor reviewId={reviewId} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); toast("Saved — your review is back in moderation", "good"); router.refresh(); }} />;
  return (
    <div className="card p-5">
      {children}
      <div className="mt-3 flex gap-2 border-t border-line pt-3">
        <button onClick={() => setEditing(true)} disabled={busy} className="btn-ghost btn-sm">Edit review</button>
        <button onClick={remove} disabled={busy} className="btn-ghost btn-sm text-bad">Delete</button>
      </div>
      {confirmDialog}
    </div>
  );
}
