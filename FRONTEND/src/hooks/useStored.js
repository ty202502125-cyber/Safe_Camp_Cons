import { useEffect, useRef, useState } from "react";
import api from "../services/api.js";

/* Merge edits made against the pre-load snapshot onto the records just
   loaded from the database, instead of overwriting the database with
   the stale snapshot. Items the user added/changed win; items that
   existed in the baseline snapshot and are now gone were deleted by
   the user. Database-only records are never dropped by accident. */
function mergeLoadedWithEdits(loaded, baseline, current) {
  const keyOf = (item) => String(item?.id ?? item?.name ?? "");
  const currentKeys = new Set((current || []).map(keyOf));
  const deletedKeys = new Set(
    (baseline || []).map(keyOf).filter((k) => k && !currentKeys.has(k)),
  );
  const merged = (loaded || []).filter((r) => !deletedKeys.has(keyOf(r)));
  for (const item of current || []) {
    const k = keyOf(item);
    const idx = merged.findIndex((r) => keyOf(r) === k);
    if (idx >= 0) merged[idx] = item;
    else merged.push(item);
  }
  return merged;
}

export function useStored(
  key,
  initial,
  collection = null,
  enabled = true,
  readOnly = false,
) {
  const [value, setValue] = useState(() => {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : initial;
    } catch {
      return initial;
    }
  });
  const valueRef = useRef(value);
  // Snapshot the value first rendered with (local cache or seed). Edits
  // made before the database load finishes are diffed against this.
  const baselineRef = useRef(value);
  const changedBeforeLoad = useRef(false);
  const loadingRef = useRef(false);
  // `initial` is often written as a literal (for example `[]`). Keep it in a
  // ref so a new array on every render does not restart the database loader.
  const initialRef = useRef(initial);
  initialRef.current = initial;
  useEffect(() => {
    const syncFromOtherTab = (event) => {
      if (event.key !== key) return;
      try {
        setValue(
          event.newValue === null
            ? initialRef.current
            : JSON.parse(event.newValue),
        );
      } catch {
        setValue(initialRef.current);
      }
    };
    window.addEventListener("storage", syncFromOtherTab);
    return () => window.removeEventListener("storage", syncFromOtherTab);
  }, [key]);
  const [databaseReady, setDatabaseReady] = useState(!collection);
  useEffect(() => {
    if (!collection || !enabled) return undefined;
    let active = true;
    loadingRef.current = true;
    api
      .getCollection(collection)
      .then((records) => {
        if (!active) return;
        if (changedBeforeLoad.current) {
          // The user edited this collection while the old snapshot was still
          // loading. Merge their edits onto the loaded records instead of
          // replacing the database with the stale snapshot (which could
          // drop records that only exist in the database).
          changedBeforeLoad.current = false;
          const merged = mergeLoadedWithEdits(
            records,
            baselineRef.current,
            valueRef.current,
          );
          valueRef.current = merged;
          setValue(merged);
          try {
            localStorage.setItem(key, JSON.stringify(merged));
          } catch {
            /* local cache is optional */
          }
          return readOnly ? undefined : api.saveCollection(collection, merged);
        }
        if (records.length) {
          valueRef.current = records;
          setValue(records);
          try {
            localStorage.setItem(key, JSON.stringify(records));
          } catch {
            /* local cache is optional */
          }
          return undefined;
        }
        // PostgreSQL is authoritative when a collection is empty; do not
        // restore deleted activities or enrollments from an old browser cache.
        const initialRecords = [];
        valueRef.current = initialRecords;
        setValue(initialRecords);
        try {
          localStorage.setItem(key, JSON.stringify(initialRecords));
        } catch {
          /* local cache is optional */
        }
        return readOnly
          ? undefined
          : api.saveCollection(collection, initialRecords);
      })
      .catch((error) =>
        console.error(
          `Could not load ${collection} from the database:`,
          error.message,
        ),
      )
      .finally(() => {
        if (active) {
          loadingRef.current = false;
          setDatabaseReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [collection, enabled, key, readOnly]);
  useEffect(() => {
    if (
      !collection ||
      !enabled ||
      readOnly ||
      loadingRef.current ||
      !databaseReady
    )
      return;
    const timer = window.setTimeout(() => {
      api
        .saveCollection(collection, value)
        .catch((error) =>
          console.error(
            `Could not save ${collection} to the database:`,
            error.message,
          ),
        );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [collection, databaseReady, enabled, readOnly, value]);
  const set = (next) => {
    if (collection && (!databaseReady || loadingRef.current))
      changedBeforeLoad.current = true;
    valueRef.current = next;
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  return [value, set];
}
