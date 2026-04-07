import "dotenv/config";
import http from "node:http";
import https from "node:https";
import axios from "axios";
import * as cheerio from "cheerio";
import cron from "node-cron";
import { prisma } from "../src/lib/db";
import {
  makeTranslation,
  modelTranslation,
  bodyTypeTranslation,
  transmissionTranslation,
  fuelTypeTranslation,
  driveTypeTranslation,
  colorTranslation,
  translateStrict,
  parsePrice,
  parseMileage,
  parseYear,
} from "../src/lib/translation";

const BASE_URL = "https://www.carsensor.net";
const SEARCH_URL = `${BASE_URL}/usedcar/index{page}.html`;
const MAX_PAGES = Number(process.env.SCRAPER_MAX_PAGES) || 5;
/** Pause after each list page (politeness + reduce rate limits). */
const PAGE_DELAY_MS = Number(process.env.SCRAPER_PAGE_DELAY_MS) || 1200;
const MAX_IMAGES_PER_CAR = 10;
/** When not "0", every listing on the page gets a detail fetch so `images[]` is filled like on CarSensor. */
const ENRICH_ALL_LISTINGS = process.env.SCRAPER_ENRICH_ALL !== "0";
/** Parallel detail fetches per list page (try 3–6 on a good connection). */
const DETAIL_CONCURRENCY = Math.max(
  1,
  Math.floor(Number(process.env.SCRAPER_DETAIL_CONCURRENCY) || 4)
);
/** Parallel DB upserts (stay ≤ Prisma pool size, usually ~5–10 is fine). */
const SAVE_CONCURRENCY = Math.max(
  1,
  Math.floor(Number(process.env.SCRAPER_SAVE_CONCURRENCY) || 6)
);
/**
 * Default: axios first (many environments see `fetch()` fail then succeed on axios — skipping fetch saves a full RTT per URL).
 * Set SCRAPER_FETCH_FIRST=1 to try native fetch before axios.
 */
const FETCH_FIRST = process.env.SCRAPER_FETCH_FIRST === "1";
const MAX_RETRIES = 3;

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 50 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 50 });

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
];

const getRandomUserAgent = (): string =>
  USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Bounded concurrency pool (parallel I/O without spawning N promises at once). */
const runPool = async <T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> => {
  const n = items.length;
  if (n === 0) return;
  let next = 0;
  const workers = Math.min(Math.max(1, concurrency), n);
  const runWorker = async () => {
    while (true) {
      const i = next;
      next += 1;
      if (i >= n) return;
      await worker(items[i]!, i);
    }
  };
  await Promise.all(Array.from({ length: workers }, () => runWorker()));
};

const requestHeaders = (): Record<string, string> => ({
  "User-Agent": getRandomUserAgent(),
  "Accept-Language": "ja,en;q=0.9",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Cache-Control": "no-cache",
  Referer: `${BASE_URL}/`,
});

const formatFetchError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const http = error.response?.status;
    const bits = [
      error.code,
      error.message.replace(/^Error:\s*/i, "").slice(0, 160),
      http != null ? `HTTP ${http}` : null,
    ].filter(Boolean);
    return bits.join(" — ") || "axios error";
  }
  if (error instanceof Error) {
    if (error.name === "AbortError") return "timeout (aborted)";
    return error.message;
  }
  return String(error);
};

/** Prefer `fetch` (Undici): often behaves differently from axios for TLS / IPv6 / proxies. */
const fetchHtmlNative = async (url: string): Promise<string> => {
  const controller = new AbortController();
  const timeoutMs = 45_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: requestHeaders(),
      redirect: "follow",
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
};

const fetchHtmlAxios = async (url: string): Promise<string> => {
  const response = await axios.get<string>(url, {
    headers: requestHeaders(),
    timeout: 45_000,
    maxRedirects: 10,
    responseType: "text",
    transitional: { clarifyTimeoutError: true },
    httpAgent,
    httpsAgent,
  });
  return response.data;
};

const fetchHtmlOnce = async (url: string): Promise<string> => {
  if (FETCH_FIRST) {
    try {
      return await fetchHtmlNative(url);
    } catch (nativeErr) {
      console.warn(
        `[Scraper] fetch() failed (${formatFetchError(nativeErr)}), trying axios...`
      );
      return await fetchHtmlAxios(url);
    }
  }
  try {
    return await fetchHtmlAxios(url);
  } catch (axiosErr) {
    console.warn(
      `[Scraper] axios failed (${formatFetchError(axiosErr)}), trying fetch...`
    );
    return await fetchHtmlNative(url);
  }
};

const fetchWithRetry = async (url: string, retries = MAX_RETRIES): Promise<string> => {
  let lastError: unknown;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fetchHtmlOnce(url);
    } catch (error) {
      lastError = error;
      const isLast = attempt === retries - 1;
      if (isLast) break;

      const backoff = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
      console.warn(
        `[Scraper] Attempt ${attempt + 1}/${retries} failed (${formatFetchError(error)}), retrying in ${Math.round(backoff)}ms...`
      );
      await sleep(backoff);
    }
  }
  console.error(
    `[Scraper] Giving up on ${url} after ${retries} tries: ${formatFetchError(lastError)}`
  );
  throw lastError;
};

interface RawCarData {
  externalId: string;
  url: string;
  makeJa: string | null;
  make: string;
  modelJa: string | null;
  model: string;
  year: number | null;
  price: number | null;
  mileage: number | null;
  bodyType: string | null;
  engineSize: string | null;
  transmission: string | null;
  fuelType: string | null;
  driveType: string | null;
  color: string | null;
  location: string | null;
  imageUrl: string | null;
  images: string[];
  description: string | null;
}

const parseListPage = (html: string): RawCarData[] => {
  const $ = cheerio.load(html);
  const cars: RawCarData[] = [];

  // CarSensor list pages use various selectors; we try multiple patterns
  // Pattern 1: Standard search result items
  $(".casetBody, .cassetteWrap, .js-cassette, [data-vin]").each((_, el) => {
    try {
      const $el = $(el);

      // Extract URL — link to the detail page
      const linkEl = $el.find("a[href*='/usedcar/detail/']").first();
      const href = linkEl.attr("href") || "";
      const url = href.startsWith("http") ? href : `${BASE_URL}${href}`;

      // Extract external ID from URL
      const idMatch = href.match(/detail\/([^/]+)\//);
      const externalId = idMatch?.[1] || href.replace(/\W/g, "").slice(-20);
      if (!externalId) return;

      // Image
      const imgEl = $el.find("img").first();
      const imageUrl = imgEl.attr("src") || imgEl.attr("data-src") || null;

      // Make and model — typically in the title/heading
      const titleEl = $el
        .find(".cassetteMain__title, .cassetteMain__heading, h3, .carName")
        .first();
      const titleText = titleEl.text().trim();
      const titleParts = titleText.split(/\s+/);

      const makeJa = titleParts[0] || null;
      const modelJa = titleParts.slice(1).join(" ") || null;
      const make = translateStrict(makeJa, makeTranslation);
      const model = translateStrict(modelJa, modelTranslation);

      // Price
      const priceEl = $el.find(".cassetteMain__price, .price, [class*='price']").first();
      const price = parsePrice(priceEl.text());

      // Spec table items
      const specText = $el.find(".cassetteMain__spec, .specList, table").text();

      // Year
      const yearEl = $el.find("[class*='year'], .inspectionExpire").first();
      const year = parseYear(yearEl.text()) || parseYear(specText);

      // Mileage
      const mileageTexts = specText.match(/[\d.]+万?km/i);
      const mileage = parseMileage(mileageTexts?.[0] || null);

      // Other specs from spec text
      const bodyType = extractSpec($, $el, specText, bodyTypeTranslation);
      const transmission = extractSpec($, $el, specText, transmissionTranslation);
      const fuelType = extractSpec($, $el, specText, fuelTypeTranslation);
      const color = extractSpec($, $el, specText, colorTranslation);

      // Engine size
      const engineMatch = specText.match(/([\d.]+)[cсCС]{2}/);
      const engineSize = engineMatch ? `${engineMatch[1]}cc` : null;

      // Drive type
      const driveType = extractSpec($, $el, specText, driveTypeTranslation);

      // Location
      const locationEl = $el.find("[class*='area'], [class*='location']").first();
      const location = locationEl.text().trim() || null;

      cars.push({
        externalId,
        url,
        makeJa,
        make: make ?? "",
        modelJa,
        model: model ?? "",
        year,
        price,
        mileage,
        bodyType,
        engineSize,
        transmission,
        fuelType,
        driveType,
        color,
        location,
        imageUrl,
        images: imageUrl ? [imageUrl] : [],
        description: titleText || null,
      });
    } catch (err) {
      console.warn("[Scraper] Failed to parse car element:", err);
    }
  });

  return cars;
};

const extractSpec = (
  _$: unknown,
  _$el: unknown,
  specText: string,
  dict: Record<string, string>
): string | null => {
  for (const [ja, en] of Object.entries(dict).sort((a, b) => b[0].length - a[0].length)) {
    if (specText.includes(ja)) return en;
  }
  return null;
};

const firstUrlFromSrcset = (srcset: string | undefined): string | null => {
  if (!srcset?.trim()) return null;
  const part = srcset.split(",")[0]?.trim();
  if (!part) return null;
  return part.split(/\s+/)[0] ?? null;
};

const normalizeDetailImageUrl = (raw: string | undefined | null): string | null => {
  if (!raw) return null;
  let u = raw.trim();
  if (!u || u.startsWith("data:")) return null;
  if (u.startsWith("//")) u = `https:${u}`;
  else if (u.startsWith("/")) u = `${BASE_URL}${u}`;
  try {
    const { pathname } = new URL(u);
    const p = pathname.toLowerCase();
    if (
      p.includes("logo") ||
      p.includes("icon") ||
      p.includes("banner") ||
      p.includes("spacer") ||
      p.includes("pixel")
    ) {
      return null;
    }
  } catch {
    return null;
  }
  return u;
};

const collectDetailGalleryImages = ($: cheerio.CheerioAPI): string[] => {
  const seen = new Set<string>();
  const add = (raw: string | undefined | null) => {
    const u = normalizeDetailImageUrl(raw);
    if (u) seen.add(u);
  };

  $("img").each((_, el) => {
    const $el = $(el);
    add($el.attr("src"));
    add($el.attr("data-src"));
    add($el.attr("data-original"));
    add($el.attr("data-lazy-src"));
    add(firstUrlFromSrcset($el.attr("srcset")));
  });

  $("source[srcset]").each((_, el) => {
    add(firstUrlFromSrcset($(el).attr("srcset")));
  });

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (href && /\.(jpe?g|webp|png)(\?|$)/i.test(href)) add(href);
  });

  return [...seen];
};

const parseDetailPage = async (url: string): Promise<Partial<RawCarData>> => {
  try {
    const html = await fetchWithRetry(url);
    const $ = cheerio.load(html);

    const images = collectDetailGalleryImages($);

    const specTable: Record<string, string> = {};
    $("th, dt").each((_, el) => {
      const key = $(el).text().trim();
      const val = $(el).next("td, dd").text().trim();
      if (key && val) specTable[key] = val;
    });

    const mileage =
      parseMileage(specTable["走行距離"]) || parseMileage(specTable["走行"]) || null;

    const engineSize = specTable["排気量"] || specTable["総排気量"] || null;

    const color =
      translateStrict(specTable["色"] || specTable["ボディカラー"], colorTranslation) ||
      null;

    const transmission =
      translateStrict(
        specTable["ミッション"] || specTable["変速機"],
        transmissionTranslation
      ) || null;

    const fuelType =
      translateStrict(specTable["燃料"] || specTable["使用燃料"], fuelTypeTranslation) ||
      null;

    const driveType =
      translateStrict(specTable["駆動方式"], driveTypeTranslation) || null;

    const description = $("meta[name='description']").attr("content") || null;

    return {
      images: images.length > 0 ? images : undefined,
      mileage: mileage ?? undefined,
      engineSize: engineSize ?? undefined,
      color: color ?? undefined,
      transmission: transmission ?? undefined,
      fuelType: fuelType ?? undefined,
      driveType: driveType ?? undefined,
      description: description ?? undefined,
    };
  } catch (err) {
    console.warn(`[Scraper] Failed to parse detail page ${url}:`, err);
    return {};
  }
};

const saveCars = async (cars: RawCarData[]): Promise<number> => {
  let saved = 0;

  await runPool(cars, SAVE_CONCURRENCY, async (car) => {
    try {
      const images = [...new Set((car.images ?? []).filter(Boolean))].slice(
        0,
        MAX_IMAGES_PER_CAR
      );
      const coverImage = images[0] ?? car.imageUrl ?? null;

      await prisma.car.upsert({
        where: { externalId: car.externalId },
        update: {
          make: car.make,
          makeJa: car.makeJa,
          model: car.model,
          modelJa: car.modelJa,
          year: car.year,
          price: car.price,
          mileage: car.mileage,
          bodyType: car.bodyType,
          engineSize: car.engineSize,
          transmission: car.transmission,
          fuelType: car.fuelType,
          driveType: car.driveType,
          color: car.color,
          location: car.location,
          imageUrl: coverImage,
          images,
          description: car.description,
          url: car.url,
        },
        create: {
          externalId: car.externalId,
          url: car.url,
          make: car.make,
          makeJa: car.makeJa,
          model: car.model,
          modelJa: car.modelJa,
          year: car.year,
          price: car.price,
          mileage: car.mileage,
          bodyType: car.bodyType,
          engineSize: car.engineSize,
          transmission: car.transmission,
          fuelType: car.fuelType,
          driveType: car.driveType,
          color: car.color,
          location: car.location,
          imageUrl: coverImage,
          images,
          description: car.description,
        },
      });
      saved += 1;
    } catch (err) {
      console.error(`[Scraper] Failed to save car ${car.externalId}:`, err);
    }
  });

  return saved;
};

const scrapeCarSensor = async (): Promise<void> => {
  const startTime = Date.now();
  console.log(`[Scraper] Starting scrape at ${new Date().toISOString()}`);
  console.log(
    `[Scraper] Config: pages≤${MAX_PAGES}, pageDelay=${PAGE_DELAY_MS}ms, detailConcurrency=${DETAIL_CONCURRENCY}, saveConcurrency=${SAVE_CONCURRENCY}, enrichAll=${ENRICH_ALL_LISTINGS}, fetchFirst=${FETCH_FIRST}`
  );

  let totalCars = 0;
  let totalSaved = 0;

  for (let page = 1; page <= MAX_PAGES; page++) {
    try {
      const pageUrl = SEARCH_URL.replace("{page}", page === 1 ? "" : `${page}`);
      console.log(`[Scraper] Fetching page ${page}: ${pageUrl}`);

      const html = await fetchWithRetry(pageUrl);
      const cars = parseListPage(html);

      if (cars.length === 0) {
        console.log(`[Scraper] No cars found on page ${page}, stopping.`);
        break;
      }

      // Enrich with detail page (gallery + richer specs). SCRAPER_ENRICH_ALL=0 → only first 5 on the page.
      const enrichLimit = ENRICH_ALL_LISTINGS ? cars.length : Math.min(5, cars.length);
      const enrichSlots = Array.from({ length: enrichLimit }, (_, i) => i);
      await runPool(enrichSlots, DETAIL_CONCURRENCY, async (i) => {
        const row = cars[i];
        if (!row?.url) return;
        const details = await parseDetailPage(row.url);
        cars[i] = { ...row, ...details } as RawCarData;
      });

      const saved = await saveCars(cars);
      totalCars += cars.length;
      totalSaved += saved;

      console.log(`[Scraper] Page ${page}: found ${cars.length}, saved/updated ${saved}`);

      await sleep(PAGE_DELAY_MS);
    } catch (err) {
      console.error(`[Scraper] Error on page ${page}:`, err);
      await sleep(PAGE_DELAY_MS * 2);
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(
    `[Scraper] Complete: ${totalCars} found, ${totalSaved} saved/updated in ${elapsed}s`
  );
};

const runOnce = async () => {
  try {
    await scrapeCarSensor();
  } catch (err) {
    console.error("[Scraper] Fatal error:", err);
  } finally {
    await prisma.$disconnect();
  }
};

const runWithCron = () => {
  console.log("[Scraper] Starting cron scheduler (every hour)");

  // Run immediately on start
  scrapeCarSensor().catch((err) => console.error("[Scraper] Initial run failed:", err));

  // Then every hour
  cron.schedule("0 * * * *", () => {
    console.log("[Scraper] Cron triggered");
    scrapeCarSensor().catch((err) => console.error("[Scraper] Cron run failed:", err));
  });
};

const mode = process.argv[2];
if (mode === "--once") {
  runOnce();
} else {
  runWithCron();
}
