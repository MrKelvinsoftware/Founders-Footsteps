"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { adminFetch } from "./adminFetch";

/**
 * Hook that syncs admin CMS data with the database.
 * Replaces the old localStorage-based approach so changes
 * survive across all devices and browsers.
 *
 * Usage:
 *   const { data, setData, save, saving, saved } = useAdminCms<MyType>("deals", defaultValue);
 */
export function useAdminCms<T>(slug: string, defaultValue: T) {
  const [data, setData] = useState<T>(defaultValue);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load from DB on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Try DB first
        const res = await fetch(`/api/admin/cms?slug=${encodeURIComponent(slug)}`);
        const json = await res.json();
        if (!cancelled && json.ok && json.data !== null) {
          setData(json.data as T);
        }
      } catch {
        // Silently fall back to defaultValue
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  // Save to DB
  const save = useCallback(async (override?: T) => {
    const payload = override ?? data;
    setSaving(true);
    try {
      await adminFetch("/api/admin/cms", {
        method: "POST",
        body: JSON.stringify({ slug, title: slug, data: payload }),
      });
      setSaved(true);
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      console.error("[useAdminCms] Save failed:", e);
      throw e;
    } finally {
      setSaving(false);
    }
  }, [slug, data]);

  return { data, setData, save, loading, saving, saved };
}
