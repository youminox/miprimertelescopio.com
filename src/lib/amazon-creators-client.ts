"use client";

import { AMAZON_TAG_ES } from "@/lib/amazon";

const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

const CLIENT_CACHE_TTL_MS = 10 * 60 * 1000;
const ASIN_RE = /^[A-Z0-9]{10}$/;

export interface AmazonLiveProduct {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at?: string;
}

export interface AmazonLiveVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface AmazonBundleRequest {
  asins?: string[];
  searchQueries?: string[];
  variationAsin?: string;
}

export interface AmazonBundleResult {
  live: boolean;
  reason?: string;
  items: Record<string, AmazonLiveProduct>;
  searches: Record<string, AmazonLiveProduct[]>;
  dimensions: string[];
  variations: AmazonLiveVariation[];
}

export interface AmazonVariationsResult {
  live: boolean;
  dimensions: string[];
  variations: AmazonLiveVariation[];
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const itemCache = new Map<string, CacheEntry<AmazonLiveProduct>>();
const searchCache = new Map<string, CacheEntry<AmazonLiveProduct[]>>();
const variationsCache = new Map<string, CacheEntry<AmazonVariationsResult>>();
const inflightRequests = new Map<string, Promise<unknown>>();

function getValidCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

function setValidCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T): void {
  map.set(key, {
    value,
    expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
  });
}

function normalizeQueryKey(query: string): string {
  return query.trim().toLowerCase();
}

export function ensureAffiliateTagES(rawUrl: string | null | undefined, fallbackUrl: string): string {
  if (!rawUrl) return fallbackUrl;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.get("tag")) {
      parsed.searchParams.set("tag", AMAZON_TAG_ES);
    }
    return parsed.toString();
  } catch {
    return fallbackUrl;
  }
}

export function formatSpanishFetchedAt(iso?: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return "";
  }
}

export async function fetchAmazonBundleES(
  req: AmazonBundleRequest
): Promise<AmazonBundleResult> {
  const cleanAsins = Array.from(
    new Set(
      (req.asins || [])
        .map((a) => String(a || "").trim().toUpperCase())
        .filter((a) => ASIN_RE.test(a))
    )
  ).slice(0, 10);

  const cleanQueries = Array.from(
    new Set(
      (req.searchQueries || [])
        .map((q) => String(q || "").trim())
        .filter(Boolean)
    )
  ).slice(0, 6);

  const cleanVariationAsin =
    req.variationAsin && ASIN_RE.test(req.variationAsin.trim().toUpperCase())
      ? req.variationAsin.trim().toUpperCase()
      : "";

  const items: Record<string, AmazonLiveProduct> = {};
  const missingAsins: string[] = [];
  for (const asin of cleanAsins) {
    const cached = getValidCache(itemCache, asin);
    if (cached) {
      items[asin] = cached;
    } else {
      missingAsins.push(asin);
    }
  }

  const searches: Record<string, AmazonLiveProduct[]> = {};
  const missingQueries: string[] = [];
  for (const q of cleanQueries) {
    const cached = getValidCache(searchCache, normalizeQueryKey(q));
    if (cached) {
      searches[q] = cached;
    } else {
      missingQueries.push(q);
    }
  }

  let dimensions: string[] = [];
  let variations: AmazonLiveVariation[] = [];
  let needVariationFetch = false;
  if (cleanVariationAsin) {
    const cachedVar = getValidCache(variationsCache, cleanVariationAsin);
    if (cachedVar) {
      dimensions = cachedVar.dimensions;
      variations = cachedVar.variations;
    } else {
      needVariationFetch = true;
    }
  }

  if (
    missingAsins.length === 0 &&
    missingQueries.length === 0 &&
    !needVariationFetch
  ) {
    const hasLive =
      Object.keys(items).length > 0 ||
      Object.values(searches).some((list) => list.length > 0) ||
      variations.length > 0;
    return {
      live: hasLive,
      items,
      searches,
      dimensions,
      variations,
    };
  }

  const dedupeKey = JSON.stringify({
    a: [...missingAsins].sort(),
    q: [...missingQueries].sort(),
    v: needVariationFetch ? cleanVariationAsin : "",
  });

  let pending = inflightRequests.get(dedupeKey) as
    | Promise<{
        live: boolean;
        reason?: string;
        items: Record<string, AmazonLiveProduct>;
        searches: Record<string, AmazonLiveProduct[]>;
        dimensions: string[];
        variations: AmazonLiveVariation[];
      }>
    | undefined;

  if (!pending) {
    pending = (async () => {
      try {
        const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "bundle",
            country: "ES",
            partner_tag: AMAZON_TAG_ES,
            asins: missingAsins,
            search_queries: missingQueries,
            ...(needVariationFetch ? { variation_asin: cleanVariationAsin } : {}),
          }),
        });
        if (!res.ok) {
          return {
            live: false,
            reason: `http_${res.status}`,
            items: {},
            searches: {},
            dimensions: [],
            variations: [],
          };
        }
        const data = await res.json();
        const fetchedItems: Record<string, AmazonLiveProduct> =
          data?.items && typeof data.items === "object" ? data.items : {};
        const fetchedSearches: Record<string, AmazonLiveProduct[]> =
          data?.searches && typeof data.searches === "object" ? data.searches : {};
        const fetchedDimensions: string[] = Array.isArray(data?.dimensions)
          ? data.dimensions
          : [];
        const fetchedVariations: AmazonLiveVariation[] = Array.isArray(
          data?.variations
        )
          ? data.variations
          : [];

        for (const [asin, item] of Object.entries(fetchedItems)) {
          if (item && item.asin) {
            setValidCache(itemCache, asin.toUpperCase(), item);
          }
        }
        for (const [q, list] of Object.entries(fetchedSearches)) {
          if (Array.isArray(list)) {
            setValidCache(searchCache, normalizeQueryKey(q), list);
            for (const item of list) {
              if (item && item.asin) {
                setValidCache(itemCache, item.asin.toUpperCase(), item);
              }
            }
          }
        }
        if (needVariationFetch && cleanVariationAsin) {
          setValidCache(variationsCache, cleanVariationAsin, {
            live: fetchedVariations.length > 0,
            dimensions: fetchedDimensions,
            variations: fetchedVariations,
          });
        }

        return {
          live: Boolean(data?.live),
          reason: typeof data?.reason === "string" ? data.reason : undefined,
          items: fetchedItems,
          searches: fetchedSearches,
          dimensions: fetchedDimensions,
          variations: fetchedVariations,
        };
      } catch {
        return {
          live: false,
          reason: "network_error",
          items: {},
          searches: {},
          dimensions: [],
          variations: [],
        };
      } finally {
        inflightRequests.delete(dedupeKey);
      }
    })();
    inflightRequests.set(dedupeKey, pending);
  }

  const fetched = await pending;
  const mergedItems: Record<string, AmazonLiveProduct> = {
    ...items,
    ...fetched.items,
  };
  const mergedSearches: Record<string, AmazonLiveProduct[]> = {
    ...searches,
    ...fetched.searches,
  };
  const finalDimensions = needVariationFetch ? fetched.dimensions : dimensions;
  const finalVariations = needVariationFetch ? fetched.variations : variations;

  const hasAnyLive =
    Object.keys(mergedItems).length > 0 ||
    Object.values(mergedSearches).some((arr) => arr.length > 0) ||
    finalVariations.length > 0;

  return {
    live: hasAnyLive && (fetched.live || Object.keys(items).length > 0 || Object.keys(searches).length > 0),
    reason: hasAnyLive ? undefined : fetched.reason,
    items: mergedItems,
    searches: mergedSearches,
    dimensions: finalDimensions,
    variations: finalVariations,
  };
}

export async function fetchAmazonVariationsES(
  asin: string
): Promise<AmazonVariationsResult> {
  const cleanAsin = String(asin || "").trim().toUpperCase();
  if (!ASIN_RE.test(cleanAsin)) {
    return { live: false, dimensions: [], variations: [] };
  }

  const cached = getValidCache(variationsCache, cleanAsin);
  if (cached) return cached;

  const dedupeKey = `var:${cleanAsin}`;
  let pending = inflightRequests.get(dedupeKey) as
    | Promise<AmazonVariationsResult>
    | undefined;

  if (!pending) {
    pending = (async () => {
      try {
        const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "variations",
            country: "ES",
            partner_tag: AMAZON_TAG_ES,
            asin: cleanAsin,
          }),
        });
        if (!res.ok) {
          return { live: false, dimensions: [], variations: [] };
        }
        const data = await res.json();
        const result: AmazonVariationsResult = {
          live: Boolean(data?.live && Array.isArray(data?.variations) && data.variations.length > 0),
          dimensions: Array.isArray(data?.dimensions) ? data.dimensions : [],
          variations: Array.isArray(data?.variations) ? data.variations : [],
        };
        setValidCache(variationsCache, cleanAsin, result);
        return result;
      } catch {
        return { live: false, dimensions: [], variations: [] };
      } finally {
        inflightRequests.delete(dedupeKey);
      }
    })();
    inflightRequests.set(dedupeKey, pending);
  }

  return pending;
}

export async function fetchAmazonSearchAlternativesES(
  keywords: string,
  limit = 3
): Promise<AmazonLiveProduct[]> {
  const cleanKeywords = String(keywords || "").trim();
  if (!cleanKeywords) return [];

  const qKey = normalizeQueryKey(cleanKeywords);
  const cached = getValidCache(searchCache, qKey);
  if (cached) return cached.slice(0, limit);

  const dedupeKey = `search:${qKey}:${limit}`;
  let pending = inflightRequests.get(dedupeKey) as
    | Promise<AmazonLiveProduct[]>
    | undefined;

  if (!pending) {
    pending = (async () => {
      try {
        const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "search",
            country: "ES",
            partner_tag: AMAZON_TAG_ES,
            keywords: cleanKeywords,
            limit: Math.min(Math.max(limit, 1), 6),
          }),
        });
        if (!res.ok) return [];
        const data = await res.json();
        const list: AmazonLiveProduct[] = Array.isArray(data?.results)
          ? data.results
          : [];
        setValidCache(searchCache, qKey, list);
        return list;
      } catch {
        return [];
      } finally {
        inflightRequests.delete(dedupeKey);
      }
    })();
    inflightRequests.set(dedupeKey, pending);
  }

  return pending;
}
