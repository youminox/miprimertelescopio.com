"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AmazonProductRecommendation,
  AmazonStoreRegion,
  AMAZON_TAG_ES,
  AMAZON_TAG_US,
  buildAmazonUrl,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import {
  AmazonLiveProduct,
  AmazonLiveVariation,
  ensureAffiliateTagES,
  fetchAmazonBundleES,
  fetchAmazonSearchAlternativesES,
  fetchAmazonVariationsES,
  formatSpanishFetchedAt,
} from "@/lib/amazon-creators-client";
import { trackClick } from "@/lib/client-constants";

interface AmazonAffiliateBoxProps {
  variant: "verdict" | "vs" | "inline" | "showcase" | "sidebar";
  sectionTitle: string;
  sectionSubtitle: string;
  products: [
    AmazonProductRecommendation,
    AmazonProductRecommendation,
    AmazonProductRecommendation,
  ];
  vsCompetitor?: AmazonProductRecommendation;
  source?: string;
}

interface ResolvedOffer {
  live: boolean;
  asin: string | null;
  imageUrl: string | null;
  priceDisplay: string | null;
  listPriceDisplay: string | null;
  savingsPercentage: number | null;
  inStock: boolean;
  isOutOfStock: boolean;
  fetchedAt: string | null;
  url: string;
  alternatives: AmazonLiveProduct[];
}

function CategoryIcon({
  type,
  size = "md",
}: {
  type: AmazonProductRecommendation["categoryType"];
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "lg"
      ? "h-24 w-24 text-4xl rounded-2xl"
      : size === "sm"
        ? "h-10 w-10 text-lg rounded-lg"
        : "h-14 w-14 text-2xl rounded-xl";

  if (type === "dobsonian") {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-indigo-500/15 text-indigo-900 border border-indigo-300/70 ${dim}`}
      >
        🌌
      </div>
    );
  }
  if (type === "goto-catadioptric") {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-sky-500/15 text-sky-900 border border-sky-300/70 ${dim}`}
      >
        🪐
      </div>
    );
  }
  if (type === "eyepiece-barlow") {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-amber-500/15 text-amber-900 border border-amber-300/70 ${dim}`}
      >
        🔍
      </div>
    );
  }
  if (type === "phone-finder") {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-emerald-500/15 text-emerald-900 border border-emerald-300/70 ${dim}`}
      >
        📸
      </div>
    );
  }
  if (type === "mount-case") {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-slate-800 text-sky-300 border border-slate-700 ${dim}`}
      >
        🎒
      </div>
    );
  }
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-[#070d1f] text-[#38bdf8] border border-[#4f46e5]/50 shadow-2xs ${dim}`}
    >
      🔭
    </div>
  );
}

export default function AmazonAffiliateBox({
  variant,
  sectionTitle,
  sectionSubtitle,
  products,
  vsCompetitor,
  source = "article",
}: AmazonAffiliateBoxProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const [liveReady, setLiveReady] = useState(false);
  const [itemsByAsin, setItemsByAsin] = useState<
    Record<string, AmazonLiveProduct>
  >({});
  const [searchesByQuery, setSearchesByQuery] = useState<
    Record<string, AmazonLiveProduct[]>
  >({});
  const [primaryVariations, setPrimaryVariations] = useState<
    AmazonLiveVariation[]
  >([]);
  const [variationDimensions, setVariationDimensions] = useState<string[]>([]);
  const [selectedVariationAsin, setSelectedVariationAsin] = useState<
    string | null
  >(null);
  const [extraAlternatives, setExtraAlternatives] = useState<
    Record<string, AmazonLiveProduct[]>
  >({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const allDisplayProducts = useMemo(() => {
    const list: AmazonProductRecommendation[] = [...products];
    if (vsCompetitor && !list.some((p) => p.id === vsCompetitor.id)) {
      list.push(vsCompetitor);
    }
    return list;
  }, [products, vsCompetitor]);

  const primaryProduct = products[0];

  const requestKey = useMemo(
    () =>
      allDisplayProducts
        .map((p) => `${p.id}:${p.asinES || ""}:${p.queryES}`)
        .join("|"),
    [allDisplayProducts]
  );

  // Fetch live ES data via deduplicated Creators API client when region === "ES"
  useEffect(() => {
    if (region !== "ES") return;

    let cancelled = false;
    const asins = allDisplayProducts
      .map((p) => p.asinES)
      .filter((a): a is string => Boolean(a));
    const searchQueries = allDisplayProducts
      .filter((p) => !p.asinES && Boolean(p.queryES))
      .map((p) => p.queryES)
      .slice(0, 6);

    fetchAmazonBundleES({
      asins,
      searchQueries,
      variationAsin: primaryProduct.asinES,
    }).then(async (res) => {
      if (cancelled) return;
      setLiveReady(res.live);
      setItemsByAsin(res.items);
      setSearchesByQuery(res.searches);

      if (res.variations.length > 0) {
        setPrimaryVariations(res.variations);
        setVariationDimensions(res.dimensions);
      } else {
        // If primary product came from SearchItems (no manual ASIN), resolve variations by discovered ASIN
        const primaryItem =
          (primaryProduct.asinES
            ? res.items[primaryProduct.asinES.toUpperCase()]
            : undefined) || res.searches[primaryProduct.queryES]?.[0];

        if (primaryItem?.asin) {
          const varRes = await fetchAmazonVariationsES(primaryItem.asin);
          if (!cancelled && varRes.variations.length > 1) {
            setPrimaryVariations(varRes.variations);
            setVariationDimensions(varRes.dimensions);
          }
        }
      }

      // If any ASIN-fetched product is out of stock and has no SearchItems alternatives yet, fetch in-stock alternatives
      for (const prod of allDisplayProducts) {
        if (prod.asinES) {
          const item = res.items[prod.asinES.toUpperCase()];
          if (item?.is_out_of_stock && prod.queryES && !res.searches[prod.queryES]) {
            const alts = await fetchAmazonSearchAlternativesES(prod.queryES, 3);
            if (!cancelled && alts.length > 0) {
              setExtraAlternatives((prev) => ({ ...prev, [prod.id]: alts }));
            }
          }
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [region, requestKey, allDisplayProducts, primaryProduct]);

  const changeRegion = (next: AmazonStoreRegion) => {
    setRegion(next);
    try {
      window.localStorage.setItem("mpt_amazon_region_v2", next);
    } catch {
      // ignore
    }
  };

  const storeName =
    region === "US" ? "Amazon.com (EE. UU.)" : "Amazon.es (España)";
  const shortStore = region === "US" ? "Amazon.com" : "Amazon.es";
  const activeTag = region === "US" ? AMAZON_TAG_US : AMAZON_TAG_ES;

  const resolveOffer = (
    prod: AmazonProductRecommendation,
    allowSelectedVariation = false
  ): ResolvedOffer => {
    const fallbackUrl = buildAmazonUrl(prod, region);
    if (region !== "ES" || !liveReady) {
      return {
        live: false,
        asin: null,
        imageUrl: null,
        priceDisplay: null,
        listPriceDisplay: null,
        savingsPercentage: null,
        inStock: false,
        isOutOfStock: false,
        fetchedAt: null,
        url: fallbackUrl,
        alternatives: [],
      };
    }

    const baseItem: AmazonLiveProduct | undefined =
      (prod.asinES ? itemsByAsin[prod.asinES.toUpperCase()] : undefined) ||
      searchesByQuery[prod.queryES]?.[0];

    const activeVar =
      allowSelectedVariation &&
      prod.id === primaryProduct.id &&
      selectedVariationAsin
        ? primaryVariations.find((v) => v.asin === selectedVariationAsin) || null
        : null;

    const searchPool =
      searchesByQuery[prod.queryES] || extraAlternatives[prod.id] || [];

    if (activeVar) {
      const alternatives = activeVar.is_out_of_stock
        ? searchPool
            .filter(
              (alt) =>
                alt.asin !== activeVar.asin &&
                alt.in_stock &&
                !alt.is_out_of_stock
            )
            .slice(0, 2)
        : [];
      return {
        live: true,
        asin: activeVar.asin,
        imageUrl:
          activeVar.image_url ||
          baseItem?.image_large_url ||
          baseItem?.image_medium_url ||
          null,
        priceDisplay: activeVar.price_display || null,
        listPriceDisplay: activeVar.list_price_display || null,
        savingsPercentage: activeVar.savings_percentage ?? null,
        inStock: activeVar.in_stock,
        isOutOfStock: activeVar.is_out_of_stock,
        fetchedAt: baseItem?.fetched_at || null,
        url: ensureAffiliateTagES(activeVar.detail_page_url, fallbackUrl),
        alternatives,
      };
    }

    if (!baseItem) {
      return {
        live: false,
        asin: null,
        imageUrl: null,
        priceDisplay: null,
        listPriceDisplay: null,
        savingsPercentage: null,
        inStock: false,
        isOutOfStock: false,
        fetchedAt: null,
        url: fallbackUrl,
        alternatives: [],
      };
    }

    const alternatives = baseItem.is_out_of_stock
      ? searchPool
          .filter(
            (alt) =>
              alt.asin !== baseItem.asin && alt.in_stock && !alt.is_out_of_stock
          )
          .slice(0, 2)
      : [];

    return {
      live: true,
      asin: baseItem.asin,
      imageUrl: baseItem.image_large_url || baseItem.image_medium_url || null,
      priceDisplay: baseItem.price_display || null,
      listPriceDisplay: baseItem.list_price_display || null,
      savingsPercentage: baseItem.savings_percentage ?? null,
      inStock: Boolean(baseItem.in_stock),
      isOutOfStock: Boolean(baseItem.is_out_of_stock),
      fetchedAt: baseItem.fetched_at || null,
      url: ensureAffiliateTagES(baseItem.detail_page_url, fallbackUrl),
      alternatives,
    };
  };

  const onAmazonClick = (
    prod: AmazonProductRecommendation,
    pos: string,
    resolvedUrl?: string
  ) => {
    const url = resolvedUrl || buildAmazonUrl(prod, region);
    trackClick(`${source}-${variant}-${pos}`, {
      article_slug: prod.id,
      article_title: prod.title,
      category: "amazon",
      target_url: url,
    });
  };

  const latestFetchedAt = useMemo(() => {
    if (region !== "ES" || !liveReady) return "";
    const timestamps: string[] = [];
    for (const item of Object.values(itemsByAsin)) {
      if (item?.fetched_at) timestamps.push(item.fetched_at);
    }
    for (const list of Object.values(searchesByQuery)) {
      for (const item of list) {
        if (item?.fetched_at) timestamps.push(item.fetched_at);
      }
    }
    timestamps.sort();
    return formatSpanishFetchedAt(timestamps[timestamps.length - 1] || null);
  }, [region, liveReady, itemsByAsin, searchesByQuery]);

  const ProductVisual = ({
    prod,
    imageUrl,
    size = "md",
  }: {
    prod: AmazonProductRecommendation;
    imageUrl: string | null;
    size?: "sm" | "md" | "lg";
  }) => {
    const frameSize =
      size === "lg"
        ? "h-28 w-28 sm:h-32 sm:w-32 rounded-2xl p-2"
        : size === "sm"
          ? "h-12 w-12 rounded-lg p-1"
          : "h-20 w-20 rounded-xl p-1.5";

    if (imageUrl && !failedImages[imageUrl]) {
      return (
        <div
          className={`flex shrink-0 items-center justify-center bg-white border border-slate-200/90 shadow-xs overflow-hidden ${frameSize}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={prod.title}
            loading="lazy"
            decoding="async"
            onError={() =>
              setFailedImages((prev) => ({ ...prev, [imageUrl]: true }))
            }
            className="h-full w-full object-contain"
          />
        </div>
      );
    }
    return <CategoryIcon type={prod.categoryType} size={size} />;
  };

  const LivePriceBlock = ({
    offer,
    dark = false,
    compact = false,
  }: {
    offer: ResolvedOffer;
    dark?: boolean;
    compact?: boolean;
  }) => {
    if (region !== "ES" || !offer.live) return null;

    const showPrice = Boolean(offer.priceDisplay);
    const showListPrice =
      Boolean(offer.listPriceDisplay) &&
      offer.listPriceDisplay !== offer.priceDisplay;
    const showSavings =
      typeof offer.savingsPercentage === "number" &&
      offer.savingsPercentage > 0;

    if (!showPrice && !offer.isOutOfStock) return null;

    return (
      <div className={compact ? "mt-2 space-y-1" : "mt-3 space-y-1.5"}>
        {showPrice && (
          <div className="flex flex-wrap items-baseline gap-2">
            <span
              className={`font-display font-extrabold ${
                compact ? "text-base" : "text-xl"
              } ${dark ? "text-amber-300" : "text-slate-950"}`}
            >
              {offer.priceDisplay}
            </span>
            {showListPrice && (
              <span
                className={`text-xs line-through ${
                  dark ? "text-white/60" : "text-slate-400"
                }`}
              >
                {offer.listPriceDisplay}
              </span>
            )}
            {showSavings && (
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                -{offer.savingsPercentage}%
              </span>
            )}
          </div>
        )}

        {offer.isOutOfStock ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs text-amber-950">
            <p className="font-extrabold">⚠️ Temporalmente sin stock</p>
            {offer.alternatives.length > 0 && (
              <div className="mt-1.5 space-y-1">
                <p className="text-[11px] font-semibold text-amber-900">
                  Alternativas en stock en Amazon.es:
                </p>
                {offer.alternatives.map((alt) => {
                  const altUrl = ensureAffiliateTagES(
                    alt.detail_page_url,
                    `https://www.amazon.es/dp/${alt.asin}?tag=${AMAZON_TAG_ES}`
                  );
                  return (
                    <a
                      key={alt.asin}
                      href={altUrl}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      onClick={() =>
                        trackClick(`${source}-${variant}-alt-stock`, {
                          article_slug: alt.asin,
                          article_title: alt.title || alt.asin,
                          category: "amazon",
                          target_url: altUrl,
                        })
                      }
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-slate-900 border border-amber-200 hover:border-amber-400 transition"
                    >
                      <span className="truncate">
                        {alt.title || `Modelo ${alt.asin}`}
                      </span>
                      <span className="shrink-0 text-emerald-700 font-extrabold">
                        {alt.price_display ? `${alt.price_display} →` : "Ver →"}
                      </span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          offer.inStock && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                dark
                  ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/30"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              }`}
            >
              ✓ En stock
            </span>
          )
        )}
      </div>
    );
  };

  const VariationSelector = ({ dark = false }: { dark?: boolean }) => {
    if (region !== "ES" || primaryVariations.length <= 1) return null;
    const dimLabel =
      variationDimensions.length > 0
        ? variationDimensions.join(" / ")
        : "Apertura / Versión";
    return (
      <div className="mt-3.5">
        <p
          className={`text-[11px] font-extrabold uppercase tracking-wider mb-1.5 ${
            dark ? "text-sky-300" : "text-indigo-900"
          }`}
        >
          ⚙️ {dimLabel} disponible en Amazon.es:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {primaryVariations.slice(0, 6).map((v) => {
            const active = selectedVariationAsin === v.asin;
            return (
              <button
                key={v.asin}
                type="button"
                onClick={() =>
                  setSelectedVariationAsin((cur) =>
                    cur === v.asin ? null : v.asin
                  )
                }
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#4f46e5] text-white border-[#4f46e5] shadow-xs"
                    : dark
                      ? "bg-white/10 text-white border-white/20 hover:bg-white/20"
                      : "bg-white text-slate-800 border-slate-300 hover:border-indigo-400"
                } ${v.is_out_of_stock ? "opacity-65" : ""}`}
              >
                <span>{v.label}</span>
                {v.price_display ? (
                  <span
                    className={`ml-1.5 ${
                      active
                        ? "text-amber-200"
                        : dark
                          ? "text-amber-300"
                          : "text-emerald-700"
                    }`}
                  >
                    {v.price_display}
                  </span>
                ) : null}
                {v.is_out_of_stock ? " (Sin stock)" : ""}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const LegalPriceFootnote = ({ dark = false }: { dark?: boolean }) => {
    if (region !== "ES" || !liveReady || !latestFetchedAt) return null;
    return (
      <p
        className={`mt-3 text-[11px] leading-snug ${
          dark ? "text-slate-300/80" : "text-slate-500"
        }`}
      >
        Precio y disponibilidad en Amazon.es consultados el {latestFetchedAt}{" "}
        (sujetos a cambios en Amazon.es; ID afiliado: {AMAZON_TAG_ES}).
      </p>
    );
  };

  const RegionSwitch = () => (
    <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[var(--line)] px-2.5 py-1 text-[11px] font-bold text-slate-600">
      <span>Tienda:</span>
      <button
        type="button"
        onClick={() => changeRegion("US")}
        className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
          region === "US"
            ? "bg-[#4f46e5] text-white font-extrabold"
            : "hover:text-slate-900"
        }`}
      >
        🇺🇸 Amazon.com
      </button>
      <button
        type="button"
        onClick={() => changeRegion("ES")}
        className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
          region === "ES"
            ? "bg-[#4f46e5] text-white font-extrabold"
            : "hover:text-slate-900"
        }`}
      >
        🇪🇸 Amazon.es
      </button>
    </div>
  );

  const ViewModeToggle = () => (
    <div className="inline-flex items-center rounded-full bg-white border border-[var(--line)] p-0.5 text-[11px] font-bold text-slate-600">
      <button
        type="button"
        onClick={() => setViewMode("cards")}
        className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
          viewMode === "cards"
            ? "bg-[#070d1f] text-amber-300 font-extrabold"
            : "hover:text-slate-900"
        }`}
      >
        Tarjetas
      </button>
      <button
        type="button"
        onClick={() => setViewMode("table")}
        className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
          viewMode === "table"
            ? "bg-[#070d1f] text-amber-300 font-extrabold"
            : "hover:text-slate-900"
        }`}
      >
        Tabla Comparativa
      </button>
    </div>
  );

  const ComparisonTable = ({
    items,
  }: {
    items: AmazonProductRecommendation[];
  }) => (
    <div className="mt-5 overflow-x-auto rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-sm">
      <table className="w-full min-w-[640px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 font-display text-[11px] uppercase tracking-wider text-slate-700">
            <th className="p-3">Modelo</th>
            <th className="p-3">Apertura y Montaje</th>
            <th className="p-3">Espacio / Compatibles</th>
            <th className="p-3">Precio y Stock ({shortStore})</th>
            <th className="p-3 text-right">Acción</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {items.map((item, idx) => {
            const offer = resolveOffer(item, idx === 0);
            return (
              <tr key={item.id + idx} className="hover:bg-slate-50/70">
                <td className="p-3">
                  <div className="flex items-center gap-2.5">
                    <ProductVisual
                      prod={item}
                      imageUrl={offer.imageUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-900">
                        {item.badge}
                      </span>
                      <p className="mt-1 font-display font-extrabold text-slate-900 leading-snug">
                        {item.title}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-slate-700">
                  {item.specs?.apertureAndMount || item.features[0]}
                </td>
                <td className="p-3 text-slate-700">
                  {item.specs?.factoryAndCompat || item.features[1] || "Estándar 1.25\""}
                </td>
                <td className="p-3">
                  {region === "ES" && offer.live && offer.priceDisplay ? (
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="font-display text-sm font-extrabold text-slate-950">
                          {offer.priceDisplay}
                        </span>
                        {offer.listPriceDisplay &&
                          offer.listPriceDisplay !== offer.priceDisplay && (
                            <span className="text-[11px] line-through text-slate-400">
                              {offer.listPriceDisplay}
                            </span>
                          )}
                        {typeof offer.savingsPercentage === "number" &&
                          offer.savingsPercentage > 0 && (
                            <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              -{offer.savingsPercentage}%
                            </span>
                          )}
                      </div>
                      {offer.isOutOfStock ? (
                        <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                          Temporalmente sin stock
                        </span>
                      ) : offer.inStock ? (
                        <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          ✓ En stock
                        </span>
                      ) : null}
                    </div>
                  ) : region === "ES" && offer.live && offer.isOutOfStock ? (
                    <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                      Temporalmente sin stock
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500">
                      Consultar en {shortStore}
                    </span>
                  )}
                </td>
                <td className="p-3 text-right">
                  <a
                    href={offer.url}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    onClick={() =>
                      onAmazonClick(item, `table-${idx + 1}`, offer.url)
                    }
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-gradient-to-r from-[#fef08a] to-[#f59e0b] px-3 py-2 font-display text-[11px] font-extrabold text-slate-950 shadow-xs hover:brightness-105 transition"
                  >
                    Ver en {shortStore} →
                  </a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  // 1. VERDICT VARIANT
  if (variant === "verdict") {
    const primaryOffer = resolveOffer(primaryProduct, true);
    return (
      <section
        aria-label="Recomendación destacada de telescopio y accesorios compatibles en Amazon"
        className="my-8 rounded-3xl border-2 border-[#4f46e5]/35 bg-gradient-to-br from-[#eef2ff] via-white to-[#fef3c7]/50 p-5 sm:p-7 shadow-[0_20px_50px_-28px_rgba(79,70,229,0.3)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#070d1f] px-3 py-1 text-xs font-extrabold text-amber-300">
            {primaryProduct.badge}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <ViewModeToggle />
            <RegionSwitch />
          </div>
        </div>

        {viewMode === "table" ? (
          <>
            <ComparisonTable items={products} />
            <LegalPriceFootnote />
          </>
        ) : (
          <>
            <div className="mt-5 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <ProductVisual
                    prod={primaryProduct}
                    imageUrl={primaryOffer.imageUrl}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                      {primaryProduct.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                      {primaryProduct.subtitle}
                    </p>
                    <LivePriceBlock offer={primaryOffer} />
                    <VariationSelector />
                  </div>
                </div>

                {primaryProduct.specs && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl bg-white/95 border border-[var(--line)] p-3.5 text-xs">
                    <div>
                      <span className="font-extrabold text-[#3730a3] uppercase block">
                        💵 Presupuesto en Amazon
                      </span>
                      <span className="text-slate-800 font-semibold">
                        {region === "ES" && primaryOffer.live && primaryOffer.priceDisplay
                          ? `${primaryOffer.priceDisplay} en Amazon.es`
                          : primaryProduct.specs.budgetRange}
                      </span>
                    </div>
                    <div>
                      <span className="font-extrabold text-[#0284c7] uppercase block">
                        🔭 Apertura y Facilidad de Montaje
                      </span>
                      <span className="text-slate-800 font-semibold">
                        {primaryProduct.specs.apertureAndMount}
                      </span>
                    </div>
                    <div>
                      <span className="font-extrabold text-[#059669] uppercase block">
                        🪐 Espacio en Casa y Qué Se Observa
                      </span>
                      <span className="text-slate-800 font-semibold">
                        {primaryProduct.specs.spaceAndTargets}
                      </span>
                    </div>
                    <div>
                      <span className="font-extrabold text-slate-800 uppercase block">
                        📦 De Fábrica y Compatibles
                      </span>
                      <span className="text-slate-800 font-semibold">
                        {primaryProduct.specs.factoryAndCompat}
                      </span>
                    </div>
                  </div>
                )}

                <ul className="mt-4 space-y-1.5 text-xs sm:text-sm text-slate-700">
                  {primaryProduct.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <span className="mt-0.5 font-extrabold text-emerald-700">
                        ✓
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col items-stretch md:w-64 gap-2.5 rounded-2xl bg-[#070d1f] p-4 text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300 text-center">
                  Disponibilidad · {storeName}
                </span>
                {region === "ES" && primaryOffer.live && primaryOffer.priceDisplay && (
                  <div className="text-center py-1">
                    <span className="font-display text-2xl font-extrabold text-amber-300">
                      {primaryOffer.priceDisplay}
                    </span>
                    {primaryOffer.listPriceDisplay &&
                      primaryOffer.listPriceDisplay !== primaryOffer.priceDisplay && (
                        <span className="ml-2 text-xs line-through text-white/60">
                          {primaryOffer.listPriceDisplay}
                        </span>
                      )}
                  </div>
                )}
                <a
                  href={primaryOffer.url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  onClick={() =>
                    onAmazonClick(primaryProduct, "verdict-cta", primaryOffer.url)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fef08a] to-[#f59e0b] px-4 py-3.5 text-center font-display text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-105 transition"
                >
                  <span>{primaryProduct.ctaLabel}</span>
                  <span aria-hidden>→</span>
                </a>
                <p className="text-[11px] text-center text-white/70 leading-snug">
                  Consulta stock actual y envío en {shortStore} (ID: {activeTag})
                </p>
              </div>
            </div>
            <LegalPriceFootnote />
          </>
        )}
      </section>
    );
  }

  // 2. VS VARIANT (Side-by-side comparison)
  if (variant === "vs") {
    const rival = vsCompetitor || products[1];
    const contenders = [primaryProduct, rival];
    return (
      <section
        aria-label="Comparativa directa de telescopios en Amazon"
        className="my-8 rounded-3xl border-2 border-indigo-950/20 bg-gradient-to-b from-[#030712] to-[#0f172a] p-5 sm:p-7 text-white shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              ⚖️ Duelo Astronómico Cara a Cara en Amazon
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold mt-0.5">
              {sectionTitle}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ViewModeToggle />
            <RegionSwitch />
          </div>
        </div>

        {viewMode === "table" ? (
          <>
            <ComparisonTable items={contenders} />
            <LegalPriceFootnote dark />
          </>
        ) : (
          <>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {contenders.map((item, idx) => {
                const offer = resolveOffer(item, idx === 0);
                return (
                  <div
                    key={item.id + idx}
                    className="flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-900 shadow-lg"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-900 border border-indigo-200">
                        {item.badge}
                      </span>
                      <div className="mt-3 flex items-start gap-3">
                        <ProductVisual
                          prod={item}
                          imageUrl={offer.imageUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h4 className="font-display text-lg font-extrabold leading-snug">
                            {item.title}
                          </h4>
                          <LivePriceBlock offer={offer} compact />
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                        {item.subtitle}
                      </p>
                      {idx === 0 && <VariationSelector />}
                      {item.specs && (
                        <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-xs border border-slate-200">
                          <p>
                            <strong>💵 Presupuesto:</strong>{" "}
                            {region === "ES" && offer.live && offer.priceDisplay
                              ? `${offer.priceDisplay} en Amazon.es`
                              : item.specs.budgetRange}
                          </p>
                          <p>
                            <strong>🔭 Apertura/Montaje:</strong>{" "}
                            {item.specs.apertureAndMount}
                          </p>
                          <p>
                            <strong>🪐 Qué se ve y Espacio:</strong>{" "}
                            {item.specs.spaceAndTargets}
                          </p>
                          <p>
                            <strong>📦 De fábrica/Compat:</strong>{" "}
                            {item.specs.factoryAndCompat}
                          </p>
                        </div>
                      )}
                    </div>
                    <a
                      href={offer.url}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      onClick={() =>
                        onAmazonClick(item, `vs-${idx + 1}`, offer.url)
                      }
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#0284c7] px-4 py-3 font-display text-xs sm:text-sm font-extrabold text-white shadow hover:brightness-110 transition"
                    >
                      <span>Consultar precio en {shortStore}</span>
                      <span aria-hidden>→</span>
                    </a>
                  </div>
                );
              })}
            </div>
            <LegalPriceFootnote dark />
          </>
        )}
      </section>
    );
  }

  // 3. INLINE VARIANT (Mid-article high CTR card on 100% of pages)
  if (variant === "inline") {
    const offer = resolveOffer(primaryProduct, true);
    return (
      <aside
        aria-label="Producto recomendado en Amazon relacionado con esta guía astronómica"
        className="my-8 rounded-3xl border border-indigo-300/75 bg-gradient-to-r from-[#eef2ff] via-white to-[#fef3c7]/55 p-5 sm:p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#070d1f] px-3 py-0.5 text-[11px] font-extrabold text-amber-300">
            {primaryProduct.badge}
          </span>
          <RegionSwitch />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <ProductVisual
              prod={primaryProduct}
              imageUrl={offer.imageUrl}
              size="md"
            />
            <div className="min-w-0">
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                {primaryProduct.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                {primaryProduct.subtitle}
              </p>
              <LivePriceBlock offer={offer} compact />
              <VariationSelector />
              {primaryProduct.specs && (
                <p className="mt-2 text-xs font-semibold text-indigo-950 bg-indigo-50 border border-indigo-200/80 rounded-lg px-2.5 py-1.5">
                  🔭 <strong>{primaryProduct.specs.apertureAndMount}</strong> ·
                  📦 {primaryProduct.specs.factoryAndCompat}
                </p>
              )}
            </div>
          </div>
          <a
            href={offer.url}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            onClick={() => onAmazonClick(primaryProduct, "inline-cta", offer.url)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fef08a] to-[#f59e0b] px-5 py-3 font-display text-xs sm:text-sm font-extrabold text-slate-950 shadow hover:brightness-105 transition"
          >
            <span>{primaryProduct.ctaLabel}</span>
            <span aria-hidden>→</span>
          </a>
        </div>
        <LegalPriceFootnote />
      </aside>
    );
  }

  // 4. SIDEBAR VARIANT (Desktop sticky widget)
  if (variant === "sidebar") {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-1 pb-2.5 border-b border-[var(--line)]">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#3730a3]">
            🔭 Top {shortStore}
          </span>
          <div className="inline-flex gap-1 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => changeRegion("US")}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                region === "US"
                  ? "bg-[#4f46e5] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              🇺🇸 US
            </button>
            <button
              type="button"
              onClick={() => changeRegion("ES")}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                region === "ES"
                  ? "bg-[#4f46e5] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              🇪🇸 ES
            </button>
          </div>
        </div>
        <div className="mt-3 space-y-3">
          {products.slice(0, 2).map((item, i) => {
            const offer = resolveOffer(item, i === 0);
            return (
              <div
                key={item.id + i}
                className="rounded-xl bg-slate-50 p-3 border border-slate-200/80"
              >
                <div className="flex items-start gap-2.5">
                  <ProductVisual
                    prod={item}
                    imageUrl={offer.imageUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-extrabold text-indigo-800">
                      {i === 0
                        ? "1. Telescopio / Principal"
                        : "2. Accesorio Compatible"}
                    </span>
                    <p className="mt-0.5 font-display text-xs font-extrabold text-slate-900 line-clamp-2">
                      {item.title}
                    </p>
                  </div>
                </div>
                <LivePriceBlock offer={offer} compact />
                {!(region === "ES" && offer.live && offer.priceDisplay) &&
                  item.specs && (
                    <p className="mt-1 text-[11px] text-slate-600">
                      {item.specs.budgetRange}
                    </p>
                  )}
                <a
                  href={offer.url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  onClick={() =>
                    onAmazonClick(item, `sidebar-${i + 1}`, offer.url)
                  }
                  className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-[#070d1f] px-3 py-2 text-[11px] font-extrabold text-amber-300 hover:bg-slate-800 transition"
                >
                  Consultar en {shortStore} →
                </a>
              </div>
            );
          })}
        </div>
        <LegalPriceFootnote />
      </div>
    );
  }

  // 5. SHOWCASE VARIANT (3-card cross-sell showcase: Telescope + Eyepiece/Barlow + Phone Adapter/Case)
  return (
    <section
      aria-label="Vitrina de telescopios, oculares, Barlow y adaptadores compatibles en Amazon"
      className="my-12 rounded-3xl bg-gradient-to-br from-[#030712] via-[#070d1f] to-[#1e1b4b] p-6 sm:p-8 text-white shadow-2xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/10">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-sky-400/15 border border-sky-400/30 px-3 py-1 text-xs font-extrabold text-sky-300">
            🔭 Selección Verificada en {storeName}
          </span>
          <h2 className="mt-2.5 font-display text-2xl sm:text-3xl font-extrabold text-white">
            {sectionTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">{sectionSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ViewModeToggle />
          <RegionSwitch />
        </div>
      </div>

      {viewMode === "table" ? (
        <ComparisonTable items={products} />
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {products.map((prod, idx) => {
            const offer = resolveOffer(prod, idx === 0);
            return (
              <div
                key={prod.id + idx}
                className="flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-900 shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-900">
                      {prod.badge}
                    </span>
                  </div>

                  {offer.imageUrl && !failedImages[offer.imageUrl] ? (
                    <div className="mt-3 flex h-40 w-full items-center justify-center rounded-xl bg-white border border-slate-200/90 p-2.5 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={offer.imageUrl}
                        alt={prod.title}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [offer.imageUrl as string]: true,
                          }))
                        }
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="mt-3">
                      <CategoryIcon type={prod.categoryType} />
                    </div>
                  )}

                  <h3 className="mt-3 font-display text-lg font-extrabold leading-snug text-slate-900">
                    {prod.title}
                  </h3>
                  <LivePriceBlock offer={offer} compact />
                  {idx === 0 && <VariationSelector />}
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {prod.subtitle}
                  </p>

                  {prod.specs && (
                    <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-[11px] space-y-1">
                      <p>
                        <strong className="text-indigo-900">Presupuesto:</strong>{" "}
                        {region === "ES" && offer.live && offer.priceDisplay
                          ? `${offer.priceDisplay} en Amazon.es`
                          : prod.specs.budgetRange}
                      </p>
                      <p>
                        <strong className="text-sky-800">
                          Apertura/Montaje:
                        </strong>{" "}
                        {prod.specs.apertureAndMount}
                      </p>
                      <p>
                        <strong className="text-emerald-800">
                          De fábrica/Compat:
                        </strong>{" "}
                        {prod.specs.factoryAndCompat}
                      </p>
                    </div>
                  )}

                  <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                    {prod.features.slice(0, 3).map((f) => (
                      <li key={f} className="flex items-start gap-1.5">
                        <span className="font-extrabold text-emerald-600">
                          ✓
                        </span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={offer.url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  onClick={() =>
                    onAmazonClick(prod, `showcase-${idx + 1}`, offer.url)
                  }
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fef08a] to-[#f59e0b] px-4 py-3 font-display text-xs sm:text-sm font-extrabold text-slate-950 shadow hover:brightness-105 transition"
                >
                  <span>Ver precio y stock en {shortStore}</span>
                  <span aria-hidden>→</span>
                </a>
              </div>
            );
          })}
        </div>
      )}

      <LegalPriceFootnote dark />

      <p className="mt-3 text-[11px] text-slate-400 text-center">
        En calidad de Afiliado de Amazon ({AMAZON_TAG_US} en Amazon.com y{" "}
        {AMAZON_TAG_ES} en Amazon.es), MiPrimerTelescopio.com obtiene ingresos
        por las compras adscritas que cumplen los requisitos aplicables sin
        ningún costo adicional para ti.
      </p>
    </section>
  );
}
