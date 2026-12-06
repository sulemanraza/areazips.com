import { DATA_ERROR } from "@/lib/data/loaders";

type Props = {
  /** A table from an earlier run is still on screen below the message. */
  hasOldRows: boolean;
};

/** Data error of a bulk run, shown in the result panel (not under an input). */
export function BulkLoadError({ hasOldRows }: Props) {
  return (
    <p className="note-box bulk-error" role="alert">
      {DATA_ERROR}
      {hasOldRows ? " The table below is still from your previous list." : null}
    </p>
  );
}
