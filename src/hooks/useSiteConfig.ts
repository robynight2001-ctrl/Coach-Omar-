import { useState, useEffect, useRef, useCallback } from 'react';
import {
  doc,
  setDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db, waitForAuthReady, OperationType, handleFirestoreError } from '../lib/firebase';
import { SiteConfig } from '../types/fitness';
import { DEFAULT_SITE_CONFIG } from '../data/initialData';
import { normalizePlan } from '../lib/planPricing';
import {
  OFFICIAL_WHATSAPP_DISPLAY,
  OFFICIAL_WHATSAPP_INTERNATIONAL,
  OFFICIAL_WHATSAPP_URL,
  normalizeWhatsAppInternational,
  replaceLegacyBrandText,
} from '../lib/whatsapp';

const COLLECTION_NAME = 'site_config';
const DOC_ID = 'main';
const LOCAL_CACHE_KEY = 'coach_omar_elattar_fitness_config_v4';
const INITIAL_SERVER_TIMEOUT_MS = 12000;
const HERO_MEDIA_PRELOAD_TIMEOUT_MS = 2500;

// Recursively normalize legacy brand name & placeholder WhatsApp strings on read (preserves all DB records & media)
function normalizeLegacyBranding<T>(value: T): T {
  if (typeof value === 'string') {
    // Do not touch data URLs or external media URLs
    if (value.startsWith('data:') || (value.startsWith('http') && !value.includes('wa.me/'))) {
      return value;
    }
    return replaceLegacyBrandText(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeLegacyBranding(item)) as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = normalizeLegacyBranding(v);
    }
    return out as T;
  }
  return value;
}

// Helper to recursively remove undefined values which are rejected by Firestore
function sanitizeForFirestore(obj: any): any {
  if (obj === null || obj === undefined) {
    return null;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeForFirestore(item));
  }
  if (typeof obj === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = sanitizeForFirestore(value);
      }
    }
    return cleaned;
  }
  return obj;
}

/**
 * Normalizes a real saved Firestore SiteConfig document WITHOUT substituting
 * demo Unsplash images, demo plans, or demo transformations over saved values.
 */
function normalizeSavedConfig(data: any): SiteConfig {
  const heroData = data?.hero && typeof data.hero === 'object' ? data.hero : {};
  const aboutData = data?.about && typeof data.about === 'object' ? data.about : {};
  const subData = data?.subscription && typeof data.subscription === 'object' ? data.subscription : {};
  const calcData = data?.calculator && typeof data.calculator === 'object' ? data.calculator : {};
  const plansData = data?.plans && typeof data.plans === 'object' ? data.plans : {};
  const transData = data?.transformations && typeof data.transformations === 'object' ? data.transformations : {};
  const choicesData = data?.choices && typeof data.choices === 'object' ? data.choices : {};
  const contactData = data?.contact && typeof data.contact === 'object' ? data.contact : {};
  const footerData = data?.footer && typeof data.footer === 'object' ? data.footer : {};

  const resolvedPrimaryPhoto =
    aboutData.primaryPhoto !== undefined
      ? aboutData.primaryPhoto
      : (aboutData.primaryImage ?? '');

  const resolvedSecondaryPhoto =
    aboutData.secondaryPhoto !== undefined
      ? aboutData.secondaryPhoto
      : (aboutData.secondaryImage ?? '');

  const rawBadge = typeof heroData.badge === 'string' ? heroData.badge.trim() : '';
  const isRemovedTagline =
    /^elite\s+online\s*&\s*in-person\s+coaching$/i.test(rawBadge) ||
    rawBadge === 'تدريب احترافي أونلاين وحضوري' ||
    rawBadge === 'تدريب أونلاين وحضوري احترافي';

  const merged: SiteConfig = {
    hero: {
      badge: isRemovedTagline ? '' : rawBadge,
      mainTitle: heroData.mainTitle ?? '',
      highlightText: heroData.highlightText ?? '',
      subheadline: heroData.subheadline ?? '',
      buttonText: heroData.buttonText ?? '',
      buttonLink: heroData.buttonLink ?? '#membership-plans',
      mediaType: heroData.mediaType === 'video' ? 'video' : 'image',
      mediaUrl: heroData.mediaUrl ?? '',
      overlayDarkness:
        heroData.overlayDarkness !== undefined && heroData.overlayDarkness !== null
          ? Number(heroData.overlayDarkness)
          : 0,
    },
    about: {
      sectionTitle: aboutData.sectionTitle ?? '',
      coachName: aboutData.coachName ?? '',
      coachTitle: aboutData.coachTitle ?? undefined,
      subtitle: aboutData.subtitle ?? '',
      paragraphs: Array.isArray(aboutData.paragraphs)
        ? aboutData.paragraphs
        : (aboutData.bioParagraph1 || aboutData.bioParagraph2)
        ? [aboutData.bioParagraph1, aboutData.bioParagraph2].filter(Boolean)
        : [],
      bioParagraph1: aboutData.bioParagraph1,
      bioParagraph2: aboutData.bioParagraph2,
      credentials: Array.isArray(aboutData.credentials) ? aboutData.credentials : [],
      stats: Array.isArray(aboutData.stats) ? aboutData.stats : [],
      primaryPhoto: resolvedPrimaryPhoto,
      primaryImage: resolvedPrimaryPhoto,
      secondaryPhoto: resolvedSecondaryPhoto,
      secondaryImage: resolvedSecondaryPhoto,
      signatureText: aboutData.signatureText ?? '',
    },
    subscription: {
      sectionTitle: subData.sectionTitle ?? '',
      subtitle: subData.subtitle ?? '',
      reels: Array.isArray(subData.reels) ? subData.reels : [],
    },
    calculator: {
      badge: calcData.badge ?? DEFAULT_SITE_CONFIG.calculator?.badge ?? '',
      sectionTitle: calcData.sectionTitle ?? DEFAULT_SITE_CONFIG.calculator?.sectionTitle ?? '',
      subtitle: calcData.subtitle ?? DEFAULT_SITE_CONFIG.calculator?.subtitle ?? '',
      ctaText: calcData.ctaText ?? DEFAULT_SITE_CONFIG.calculator?.ctaText ?? '',
    },
    plans: {
      sectionTitle: plansData.sectionTitle ?? '',
      subtitle: plansData.subtitle ?? '',
      plans: Array.isArray(plansData.plans)
        ? plansData.plans.map((p: any) =>
            normalizePlan({
              ...p,
              imageUrl: p.imageUrl ?? p.image ?? '',
              image: p.imageUrl ?? p.image ?? '',
            })
          )
        : [],
    },
    paymentInfo: data?.paymentInfo || undefined,
    transformations: {
      badge: transData.badge ?? '',
      sectionTitle: transData.sectionTitle ?? '',
      subtitle: transData.subtitle ?? '',
      items: Array.isArray(transData.items) ? transData.items : [],
    },
    choices: {
      sectionTitle: choicesData.sectionTitle ?? '',
      subtitle: choicesData.subtitle ?? '',
      features: Array.isArray(choicesData.features) ? choicesData.features : [],
    },
    contact: {
      sectionTitle: contactData.sectionTitle ?? '',
      subtitle: contactData.subtitle ?? '',
      backgroundImage: contactData.backgroundImage ?? '',
      whatsappNumber: normalizeWhatsAppInternational(
        contactData.whatsappNumber || OFFICIAL_WHATSAPP_INTERNATIONAL
      ),
      email: contactData.email ?? '',
      phone:
        !contactData.phone ||
        String(contactData.phone).includes('100 000 0000') ||
        String(contactData.phone).includes('1000000000')
          ? OFFICIAL_WHATSAPP_DISPLAY
          : replaceLegacyBrandText(String(contactData.phone)),
      location: contactData.location ?? '',
      socials: {
        ...(contactData.socials || {}),
        whatsapp:
          !contactData.socials?.whatsapp ||
          String(contactData.socials.whatsapp).includes('201000000000')
            ? OFFICIAL_WHATSAPP_URL
            : String(contactData.socials.whatsapp),
      },
    },
    footer: {
      brandName: footerData.brandName ?? '',
      tagline: footerData.tagline ?? '',
      copyrightText: footerData.copyrightText ?? '',
      termsContent: footerData.termsContent ?? '',
      privacyContent: footerData.privacyContent ?? '',
      supportContent: footerData.supportContent ?? '',
    },
  };

  return normalizeLegacyBranding(merged);
}

/**
 * Normalizes imported JSON config files (may be partial).
 */
function mergeForImport(data: any): SiteConfig {
  if (!data || typeof data !== 'object') {
    return DEFAULT_SITE_CONFIG;
  }
  return normalizeSavedConfig({
    ...DEFAULT_SITE_CONFIG,
    ...data,
    hero: { ...DEFAULT_SITE_CONFIG.hero, ...(data.hero || {}) },
    about: { ...DEFAULT_SITE_CONFIG.about, ...(data.about || {}) },
    subscription: { ...DEFAULT_SITE_CONFIG.subscription, ...(data.subscription || {}) },
    calculator: { ...DEFAULT_SITE_CONFIG.calculator, ...(data.calculator || {}) },
    plans: { ...DEFAULT_SITE_CONFIG.plans, ...(data.plans || {}) },
    transformations: { ...DEFAULT_SITE_CONFIG.transformations, ...(data.transformations || {}) },
    choices: { ...DEFAULT_SITE_CONFIG.choices, ...(data.choices || {}) },
    contact: {
      ...DEFAULT_SITE_CONFIG.contact,
      ...(data.contact || {}),
      socials: { ...DEFAULT_SITE_CONFIG.contact.socials, ...(data.contact?.socials || {}) },
    },
    footer: { ...DEFAULT_SITE_CONFIG.footer, ...(data.footer || {}) },
  });
}

function readOfflineCache(): SiteConfig | null {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return normalizeSavedConfig(parsed);
  } catch {
    return null;
  }
}

function writeOfflineCache(cfg: SiteConfig): void {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Preloads the hero image before revealing the site so there is no pop-in or blank flash.
 * Resolves immediately on video, empty URL, completion, error, or safety timeout.
 */
function preloadCriticalHeroMedia(cfg: SiteConfig): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const url = cfg.hero?.mediaUrl?.trim();
  if (!url || cfg.hero?.mediaType === 'video') {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve();
      }
    };

    const timer = setTimeout(done, HERO_MEDIA_PRELOAD_TIMEOUT_MS);
    const img = new Image();
    img.onload = done;
    img.onerror = done;
    img.src = url;
    if (img.complete) {
      done();
    }
  });
}

export type SiteConfigDataSource = 'server' | 'cache' | 'empty' | null;

export function useSiteConfig() {
  // NEVER seed initial state with DEFAULT_SITE_CONFIG or stale unverified cache.
  // Content stays null until Firebase Auth + live Firestore data are verified ready.
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<SiteConfigDataSource>(null);
  const [hasOfflineFallback, setHasOfflineFallback] = useState<boolean>(() => Boolean(readOfflineCache()));
  const [retryToken, setRetryToken] = useState<number>(0);

  const [syncStatus, setSyncStatus] = useState<'synced' | 'saving' | 'error'>('synced');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [hasSavedNotice, setHasSavedNotice] = useState(false);

  const latestConfigRef = useRef<SiteConfig | null>(null);
  latestConfigRef.current = config;

  const offlineFallbackRef = useRef<SiteConfig | null>(null);
  const isInitializedRef = useRef<boolean>(false);
  const hasDirtyEditRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef<boolean>(false);

  // Save to Central Firestore Database
  const persistToFirestore = useCallback(async (newConfig: SiteConfig): Promise<{ success: boolean; error?: string }> => {
    setSyncStatus('saving');
    setSyncError(null);
    isSavingRef.current = true;
    hasDirtyEditRef.current = false;
    try {
      const docRef = doc(db, COLLECTION_NAME, DOC_ID);
      const allowedPayload = {
        hero: newConfig.hero,
        about: newConfig.about,
        ...(newConfig.subscription !== undefined ? { subscription: newConfig.subscription } : {}),
        ...(newConfig.calculator !== undefined ? { calculator: newConfig.calculator } : {}),
        plans: newConfig.plans,
        ...(newConfig.paymentInfo !== undefined ? { paymentInfo: newConfig.paymentInfo } : {}),
        transformations: newConfig.transformations,
        ...(newConfig.choices !== undefined ? { choices: newConfig.choices } : {}),
        contact: newConfig.contact,
        footer: newConfig.footer,
        _lastUpdated: new Date().toISOString(),
        _timestamp: Date.now(),
      };
      const sanitized = sanitizeForFirestore(allowedPayload);

      // Guard against Firestore 1MB document limit
      const jsonStr = JSON.stringify(sanitized);
      const sizeInBytes = new Blob([jsonStr]).size;
      if (sizeInBytes > 950000) {
        throw new Error(`حجم البيانات (${Math.round(sizeInBytes / 1024)} KB) كبير جداً ويتجاوز الحد المسموح به في قاعدة البيانات (1MB). يرجى تقليل حجم الصور المرفوعة.`);
      }

      await setDoc(docRef, sanitized);

      writeOfflineCache(newConfig);
      offlineFallbackRef.current = newConfig;
      setHasOfflineFallback(true);

      latestConfigRef.current = newConfig;
      setSyncStatus('synced');
      setSyncError(null);
      setHasSavedNotice(true);
      setTimeout(() => setHasSavedNotice(false), 2500);
      return { success: true };
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : 'فشل الحفظ في قاعدة البيانات';
      try {
        handleFirestoreError(err, OperationType.WRITE, `${COLLECTION_NAME}/${DOC_ID}`);
      } catch {
        // Structured context already logged; surface clean error state to UI
      }
      setSyncStatus('error');
      setSyncError(rawMessage);
      return { success: false, error: rawMessage || 'Database save failed' };
    } finally {
      isSavingRef.current = false;
    }
  }, []);

  // Queue debounced save
  const triggerDebouncedSave = useCallback((newConfig: SiteConfig) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    hasDirtyEditRef.current = true;
    setSyncStatus('saving');
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      persistToFirestore(newConfig);
    }, 350);
  }, [persistToFirestore]);

  // Flush any pending debounced save immediately
  const flushPendingSave = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (debounceTimerRef.current && latestConfigRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
      return await persistToFirestore(latestConfigRef.current);
    }
    return { success: true };
  }, [persistToFirestore]);

  // Ensure pending user edits are flushed if window is closed or reloaded
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (debounceTimerRef.current && hasDirtyEditRef.current && latestConfigRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        persistToFirestore(latestConfigRef.current);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [persistToFirestore]);

  // Parallel initialization: wait for Firebase Auth readiness AND live Firestore server snapshot.
  // Never flash default/demo/stale cached data before Firestore confirms the latest saved state.
  useEffect(() => {
    let isActive = true;
    let resolvedInitial = false;
    const authPromise = waitForAuthReady();

    setLoading(true);
    setLoadError(null);

    // Timeout guard so a stalled connection shows the branded error/retry screen instead of hanging forever
    const serverTimeoutId = setTimeout(() => {
      if (!isActive || resolvedInitial) return;
      const fallback = offlineFallbackRef.current || readOfflineCache();
      setHasOfflineFallback(Boolean(fallback));
      setLoadError('Connection timed out while loading saved data.');
      setLoading(false);
    }, INITIAL_SERVER_TIMEOUT_MS);

    const docRef = doc(db, COLLECTION_NAME, DOC_ID);

    const unsubscribe = onSnapshot(
      docRef,
      { includeMetadataChanges: true },
      async (docSnap) => {
        if (!isActive) return;

        const fromCache = docSnap.metadata.fromCache;

        if (docSnap.exists()) {
          const normalized = normalizeSavedConfig(docSnap.data());

          // Save cached snapshot strictly for offline fallback — do NOT reveal it while waiting for server
          if (fromCache && !resolvedInitial) {
            offlineFallbackRef.current = normalized;
            setHasOfflineFallback(true);
            return;
          }

          // Server snapshot (or live post-initialization update)
          if (!resolvedInitial) {
            resolvedInitial = true;
            clearTimeout(serverTimeoutId);

            // Finish auth check & preload critical hero media in parallel so first painted frame is final
            await Promise.all([authPromise, preloadCriticalHeroMedia(normalized)]);
            if (!isActive) return;

            isInitializedRef.current = true;
            latestConfigRef.current = normalized;
            offlineFallbackRef.current = normalized;
            setHasOfflineFallback(true);
            writeOfflineCache(normalized);
            setConfig(normalized);
            setDataSource('server');
            setSyncStatus('synced');
            setSyncError(null);
            setLoadError(null);
            setLoading(false);
            return;
          }

          // Subsequent real-time server updates: apply only when no local save is actively in flight
          if (!isSavingRef.current && !hasDirtyEditRef.current && !docSnap.metadata.hasPendingWrites) {
            latestConfigRef.current = normalized;
            offlineFallbackRef.current = normalized;
            writeOfflineCache(normalized);
            setConfig(normalized);
            setDataSource('server');
            setSyncStatus('synced');
          }
        } else {
          // Wait for server confirmation before concluding document does not exist
          if (fromCache && !resolvedInitial) {
            return;
          }

          if (!resolvedInitial) {
            resolvedInitial = true;
            clearTimeout(serverTimeoutId);
            await authPromise;
            if (!isActive) return;

            // Document truly does not exist on the server yet.
            // NEVER overwrite Firestore automatically with default values during initialization!
            isInitializedRef.current = true;
            latestConfigRef.current = DEFAULT_SITE_CONFIG;
            setConfig(DEFAULT_SITE_CONFIG);
            setDataSource('empty');
            setSyncStatus('synced');
            setLoadError(null);
            setLoading(false);
          }
        }
      },
      (error) => {
        if (!isActive) return;
        clearTimeout(serverTimeoutId);
        try {
          handleFirestoreError(error, OperationType.GET, `${COLLECTION_NAME}/${DOC_ID}`);
        } catch {
          // Structured context already logged
        }

        const fallback = offlineFallbackRef.current || readOfflineCache();
        setHasOfflineFallback(Boolean(fallback));
        setSyncStatus('error');
        const message = error?.message || 'Failed to connect to database.';
        setSyncError(message);

        if (!resolvedInitial) {
          setLoadError(message);
          setLoading(false);
        }
      }
    );

    return () => {
      isActive = false;
      clearTimeout(serverTimeoutId);
      unsubscribe();
      // Only flush pending save on unmount if the user actually made an edit while initialized
      if (debounceTimerRef.current && isInitializedRef.current && hasDirtyEditRef.current && latestConfigRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        persistToFirestore(latestConfigRef.current);
      }
    };
  }, [retryToken, persistToFirestore]);

  const retry = useCallback(() => {
    setLoadError(null);
    setLoading(true);
    setRetryToken((prev) => prev + 1);
  }, []);

  const useOfflineCache = useCallback(() => {
    const cached = offlineFallbackRef.current || readOfflineCache();
    if (cached) {
      isInitializedRef.current = true;
      latestConfigRef.current = cached;
      setConfig(cached);
      setDataSource('cache');
      setLoadError(null);
      setLoading(false);
    }
  }, []);

  const updateConfig = useCallback(
    (updater: Partial<SiteConfig> | ((prev: SiteConfig) => SiteConfig), immediate = false) => {
      const prev = latestConfigRef.current;
      if (!prev) return;
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      latestConfigRef.current = next;
      setConfig(next);
      writeOfflineCache(next);

      if (immediate) {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        persistToFirestore(next);
      } else {
        triggerDebouncedSave(next);
      }
    },
    [persistToFirestore, triggerDebouncedSave]
  );

  const updateHero = useCallback((heroUpdates: Partial<SiteConfig['hero']>) => {
    updateConfig((prev) => ({ ...prev, hero: { ...prev.hero, ...heroUpdates } }));
  }, [updateConfig]);

  const updateAbout = useCallback((aboutUpdates: Partial<SiteConfig['about']>, immediate = false) => {
    const normalized = { ...aboutUpdates };
    if (normalized.primaryPhoto !== undefined && normalized.primaryImage === undefined) {
      normalized.primaryImage = normalized.primaryPhoto;
    }
    if (normalized.primaryImage !== undefined && normalized.primaryPhoto === undefined) {
      normalized.primaryPhoto = normalized.primaryImage;
    }
    if (normalized.secondaryPhoto !== undefined && normalized.secondaryImage === undefined) {
      normalized.secondaryImage = normalized.secondaryPhoto;
    }
    if (normalized.secondaryImage !== undefined && normalized.secondaryPhoto === undefined) {
      normalized.secondaryPhoto = normalized.secondaryImage;
    }
    updateConfig((prev) => ({ ...prev, about: { ...prev.about, ...normalized } }), immediate);
  }, [updateConfig]);

  const updateSubscription = useCallback((subUpdates: Partial<SiteConfig['subscription']>) => {
    updateConfig((prev) => ({
      ...prev,
      subscription: { ...(prev.subscription || { sectionTitle: '', subtitle: '', reels: [] }), ...subUpdates },
    }));
  }, [updateConfig]);

  const updateCalculator = useCallback((calcUpdates: Partial<NonNullable<SiteConfig['calculator']>>) => {
    updateConfig((prev) => ({
      ...prev,
      calculator: { ...(prev.calculator || DEFAULT_SITE_CONFIG.calculator), ...calcUpdates },
    }));
  }, [updateConfig]);

  const updatePlans = useCallback((plansUpdates: Partial<SiteConfig['plans']>) => {
    updateConfig((prev) => ({ ...prev, plans: { ...prev.plans, ...plansUpdates } }));
  }, [updateConfig]);

  const updateTransformations = useCallback((transformationsUpdates: Partial<SiteConfig['transformations']>, immediate = false) => {
    updateConfig((prev) => ({ ...prev, transformations: { ...prev.transformations, ...transformationsUpdates } }), immediate);
  }, [updateConfig]);

  const deleteTransformation = useCallback(async (targetIdOrIndex: string | number): Promise<{ success: boolean; error?: string }> => {
    const currentConfig = latestConfigRef.current;
    if (!currentConfig) {
      return { success: false, error: 'Configuration not loaded yet.' };
    }
    const currentItems = currentConfig.transformations?.items || [];

    const nextItems = typeof targetIdOrIndex === 'number'
      ? currentItems.filter((_, i) => i !== targetIdOrIndex)
      : currentItems.filter((item, i) => item.id !== targetIdOrIndex && `trans-item-${i}` !== targetIdOrIndex && `trans-${i}` !== targetIdOrIndex);

    const nextConfig: SiteConfig = {
      ...currentConfig,
      transformations: {
        ...currentConfig.transformations,
        items: nextItems,
      },
    };

    latestConfigRef.current = nextConfig;
    setConfig(nextConfig);
    writeOfflineCache(nextConfig);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    return await persistToFirestore(nextConfig);
  }, [persistToFirestore]);

  const updateChoices = useCallback((choicesUpdates: Partial<SiteConfig['choices']>) => {
    updateConfig((prev) => ({ ...prev, choices: { ...prev.choices, ...choicesUpdates } }));
  }, [updateConfig]);

  const updateContact = useCallback((contactUpdates: Partial<SiteConfig['contact']>) => {
    updateConfig((prev) => ({ ...prev, contact: { ...prev.contact, ...contactUpdates } }));
  }, [updateConfig]);

  const updateFooter = useCallback((footerUpdates: Partial<SiteConfig['footer']>) => {
    updateConfig((prev) => ({ ...prev, footer: { ...prev.footer, ...footerUpdates } }));
  }, [updateConfig]);

  const updatePaymentInfo = useCallback((paymentUpdates: Partial<NonNullable<SiteConfig['paymentInfo']>>, immediate = false) => {
    updateConfig((prev) => ({
      ...prev,
      paymentInfo: {
        ...(prev.paymentInfo || {}),
        ...paymentUpdates,
      },
    }), immediate);
  }, [updateConfig]);

  const saveAllChangesImmediately = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!latestConfigRef.current) {
      return { success: false, error: 'Configuration not loaded yet.' };
    }
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    return await persistToFirestore(latestConfigRef.current);
  }, [persistToFirestore]);

  const resetToDefaults = useCallback(async () => {
    latestConfigRef.current = DEFAULT_SITE_CONFIG;
    setConfig(DEFAULT_SITE_CONFIG);
    await persistToFirestore(DEFAULT_SITE_CONFIG);
  }, [persistToFirestore]);

  const exportConfigJSON = useCallback(() => {
    if (!config) return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(config, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'coach_omar_elattar_fitness_backup.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }, [config]);

  const importConfigJSON = useCallback(async (jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString);
      const merged = mergeForImport(parsed);
      latestConfigRef.current = merged;
      setConfig(merged);
      await persistToFirestore(merged);
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Invalid JSON file format' };
    }
  }, [persistToFirestore]);

  return {
    config,
    loading,
    loadError,
    dataSource,
    hasOfflineFallback,
    retry,
    useOfflineCache,
    syncStatus,
    syncError,
    updateConfig,
    updateHero,
    updateAbout,
    updateSubscription,
    updateCalculator,
    updatePlans,
    updateTransformations,
    deleteTransformation,
    updateChoices,
    updateContact,
    updateFooter,
    updatePaymentInfo,
    saveAllChangesImmediately,
    flushPendingSave,
    resetToDefaults,
    exportConfigJSON,
    importConfigJSON,
    hasSavedNotice,
  };
}
