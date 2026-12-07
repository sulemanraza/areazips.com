"use client";

import { Icon } from "@/components/ui/Icon";
import { Toast, useToast } from "@/components/ui/Toast";
import { copyText } from "@/lib/exports/clipboard";

/** A line of text in a box with a Copy button (the credit line). */
export function CopyLine({ text }: { text: string }) {
  const toast = useToast();
  return (
    <div className="copy-line">
      <p>{text}</p>
      <button
        type="button"
        className="btn"
        onClick={async () =>
          toast.show(
            (await copyText(text))
              ? "Credit line copied"
              : "Could not copy – select the text and copy it by hand",
          )
        }
      >
        <Icon name="copy" size={18} />
        Copy
      </button>
      <Toast message={toast.message} />
    </div>
  );
}
