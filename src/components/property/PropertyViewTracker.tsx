"use client";

import { useEffect, useRef } from "react";

import { recordPropertyView } from "@/lib/api";

const VIEWER_STORAGE_KEY = "easypro_vid";

function readAnonViewerKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const existing = window.localStorage.getItem(VIEWER_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing.startsWith("a:") ? existing : `a:${existing}`;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function persistAnonViewerKey(viewerKey: string) {
  if (typeof window === "undefined") return;
  const raw = viewerKey.startsWith("a:") ? viewerKey.slice(2) : viewerKey;
  try {
    window.localStorage.setItem(VIEWER_STORAGE_KEY, raw);
  } catch {
    /* ignore */
  }
}

interface PropertyViewTrackerProps {
  propertyId: number | string;
}

/** Records a view once per mount from the client (auth via JWT, anon via local UUID). */
export function PropertyViewTracker({ propertyId }: PropertyViewTrackerProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current || !propertyId) return;
    sent.current = true;

    const anonKey = readAnonViewerKey();
    void recordPropertyView(propertyId, anonKey)
      .then((res) => {
        if (res.viewer_key?.startsWith("a:")) {
          persistAnonViewerKey(res.viewer_key);
        }
      })
      .catch(() => {
        /* view tracking should never block the page */
      });
  }, [propertyId]);

  return null;
}
