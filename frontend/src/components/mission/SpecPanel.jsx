import { useState } from "react";
import { Copy, Network, PencilLine, RefreshCw, Square } from "lucide-react";
import Markdown from "@/components/common/Markdown";
import { EmptyState, ErrorNote, Spinner } from "@/components/common/States";
import { copyText } from "@/lib/clipboard";

export default function SpecPanel({ mission, spec, onWrite, onSave, onPlan, hasUnits }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const editing = draft !== null;
  const text = spec.output || mission.spec;

  const save = async () => {
    setSaving(true);
    const saved = await onSave(draft);
    setSaving(false);
    if (saved) setDraft(null);
  };

  if (!text && !spec.streaming) {
    return (
      <>
        <ErrorNote>{spec.error}</ErrorNote>
        <EmptyState
          title="No spec yet"
          body="Meridian turns your goal into a spec with scope, constraints and checks. You can edit it before planning."
          action={
            <button type="button" className="btn-primary" onClick={onWrite}>
              Write the spec
            </button>
          }
        />
      </>
    );
  }

  return (
    <div>
      <div className="mb-4 flex min-h-10 flex-wrap items-center gap-2.5">
        {spec.streaming ? (
          <>
            <p className="mr-auto flex items-center gap-2.5 text-[15px] font-medium text-ink" role="status">
              <Spinner className="h-[18px] w-[18px]" /> {spec.output ? "Writing the spec" : "Reading your goal and vault"}
            </p>
            <button type="button" className="btn-ghost" onClick={spec.stop}>
              <Square className="h-3.5 w-3.5" /> Stop
            </button>
          </>
        ) : editing ? (
          <>
            <p className="mr-auto text-[15px] font-medium text-ink">Editing the spec</p>
            <button type="button" className="btn-ghost" onClick={() => setDraft(null)} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={save} disabled={saving || !draft.trim()}>
              {saving && <Spinner />} Save spec
            </button>
          </>
        ) : (
          <>
            {mission.spec && !spec.output && (
              <>
                <button type="button" className="btn-primary" onClick={onPlan}>
                  <Network className="h-4 w-4" /> {hasUnits ? "Plan again" : "Plan the work"}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setDraft(mission.spec)}>
                  <PencilLine className="h-4 w-4" /> Edit
                </button>
                <button type="button" className="btn-ghost" onClick={() => copyText(mission.spec, "Spec copied")}>
                  <Copy className="h-4 w-4" /> Copy
                </button>
              </>
            )}
            <button type="button" className="btn-ghost" onClick={onWrite}>
              <RefreshCw className="h-4 w-4" /> {spec.error ? "Try again" : "Rewrite"}
            </button>
          </>
        )}
      </div>
      {spec.error && <ErrorNote>{spec.error} This draft is incomplete and was not saved.</ErrorNote>}
      {editing ? (
        <textarea
          value={draft}
          maxLength={60_000}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Spec text"
          className="field min-h-[560px] resize-y p-6 font-mono text-[13.5px] leading-6"
        />
      ) : (
        <article className="sheet px-6 py-7 md:px-12 md:py-10">
          {text ? (
            <div className="max-w-[72ch]">
              <Markdown streaming={spec.streaming}>{text}</Markdown>
            </div>
          ) : (
            <div className="max-w-[72ch] space-y-4" aria-hidden="true">
              <div className="skeleton h-9 w-2/3" />
              <div className="skeleton h-5 w-full" />
              <div className="skeleton h-5 w-11/12" />
              <div className="skeleton h-5 w-3/4" />
            </div>
          )}
        </article>
      )}
    </div>
  );
}
