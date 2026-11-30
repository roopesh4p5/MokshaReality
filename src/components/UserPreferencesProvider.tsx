"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";

export interface SavedSearchItem {
  id: string;
  label: string;
  url: string;
  createdAt: string;
}

interface StoredPreferences {
  savedProjectIds: string[];
  compareProjectIds: string[];
  savedSearches: SavedSearchItem[];
}

interface UserPreferencesContextValue extends StoredPreferences {
  toggleSaveProject: (id: string) => void;
  toggleCompareProject: (id: string) => { added: boolean; limitReached: boolean };
  clearCompare: () => void;
  saveSearch: (label: string, url: string) => void;
  removeSavedSearch: (id: string) => void;
}

const UserPreferencesContext = createContext<UserPreferencesContextValue | null>(null);

const STORAGE_KEY = "moksha_realty_prefs_v1";
const EMPTY_PREFS: StoredPreferences = {
  savedProjectIds: [],
  compareProjectIds: [],
  savedSearches: [],
};

let cachedRaw: string | null = null;
let cachedSnapshot: StoredPreferences = EMPTY_PREFS;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): StoredPreferences {
  if (typeof window === "undefined") return EMPTY_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_PREFS;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw);
    cachedSnapshot = {
      savedProjectIds: Array.isArray(parsed.savedProjectIds) ? parsed.savedProjectIds : [],
      compareProjectIds: Array.isArray(parsed.compareProjectIds) ? parsed.compareProjectIds : [],
      savedSearches: Array.isArray(parsed.savedSearches) ? parsed.savedSearches : [],
    };
    return cachedSnapshot;
  } catch {
    return EMPTY_PREFS;
  }
}

function getServerSnapshot(): StoredPreferences {
  return EMPTY_PREFS;
}

function writeSnapshot(next: StoredPreferences) {
  const raw = JSON.stringify(next);
  cachedRaw = raw;
  cachedSnapshot = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      // ignore storage quota errors
    }
  }
  listeners.forEach((listener) => listener());
}

export function UserPreferencesProvider({ children }: { children: React.ReactNode }) {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggleSaveProject(id: string) {
    const nextSaved = prefs.savedProjectIds.includes(id)
      ? prefs.savedProjectIds.filter((item) => item !== id)
      : [...prefs.savedProjectIds, id];
    writeSnapshot({ ...prefs, savedProjectIds: nextSaved });
  }

  function toggleCompareProject(id: string) {
    if (prefs.compareProjectIds.includes(id)) {
      writeSnapshot({
        ...prefs,
        compareProjectIds: prefs.compareProjectIds.filter((item) => item !== id),
      });
      return { added: false, limitReached: false };
    }
    if (prefs.compareProjectIds.length >= 3) {
      return { added: false, limitReached: true };
    }
    writeSnapshot({
      ...prefs,
      compareProjectIds: [...prefs.compareProjectIds, id],
    });
    return { added: true, limitReached: false };
  }

  function clearCompare() {
    writeSnapshot({ ...prefs, compareProjectIds: [] });
  }

  function saveSearch(label: string, url: string) {
    const nextSearches = [
      { id: `${Date.now()}`, label, url, createdAt: new Date().toISOString() },
      ...prefs.savedSearches.filter((s) => s.url !== url).slice(0, 9),
    ];
    writeSnapshot({ ...prefs, savedSearches: nextSearches });
  }

  function removeSavedSearch(id: string) {
    writeSnapshot({
      ...prefs,
      savedSearches: prefs.savedSearches.filter((s) => s.id !== id),
    });
  }

  return (
    <UserPreferencesContext.Provider
      value={{
        ...prefs,
        toggleSaveProject,
        toggleCompareProject,
        clearCompare,
        saveSearch,
        removeSavedSearch,
      }}
    >
      {children}
    </UserPreferencesContext.Provider>
  );
}

export function useUserPreferences() {
  const ctx = useContext(UserPreferencesContext);
  if (!ctx) {
    throw new Error("useUserPreferences must be used within UserPreferencesProvider");
  }
  return ctx;
}
