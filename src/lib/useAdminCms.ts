"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { adminFetch } from "./adminFetch";

/** Shared database-backed CMS state. A failed load blocks saving so an
 * unavailable database can never be overwritten with an empty default. */
export function useAdminCms<T>(slug: string, defaultValue: T) {
  const [data, setData] = useState<T>(defaultValue);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const res = await fetch(`/api/admin/cms?slug=${encodeURIComponent(slug)}`, { credentials: "include", cache: "no-store" });
        if (!res.ok) throw new Error(`CMS load failed (${res.status})`);
        const json = await res.json();
        if (!json?.ok) throw new Error(json?.error || "The CMS did not return valid content.");
        if (!cancelled && json.data !== null && json.data !== undefined) setData(json.data as T);
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load saved content.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  const save = useCallback(async (override?: T) => {
    if (loadError) throw new Error(`Saving is blocked because the existing ${slug} content could not be loaded. Reload and try again.`);
    const payload = override ?? data;
    const previous = data;
    setSaving(true);
    try {
      const response = await adminFetch("/api/admin/cms", {
        method: "POST",
        body: JSON.stringify({ slug, title: slug, data: payload }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error || "The CMS did not confirm the save.");
      setData(payload);
      setSaved(true);
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      setData(previous);
      console.error(`[useAdminCms:${slug}] Save failed:`, error instanceof Error ? error.message : "unknown error");
      throw error;
    } finally {
      setSaving(false);
    }
  }, [slug, data, loadError]);

  return { data, setData, save, loading, saving, saved, loadError };
}
