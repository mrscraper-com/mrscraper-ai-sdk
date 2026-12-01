import { z } from "zod/v4";

// Tool inputs follow MrScraper's Standard Service Reference v1.3 (2026-11-30). Copy
// description text exactly when changing them. An input with a default is always
// sent (the default when the model leaves it out); the others only when the model
// sets them.

const url = z.url({ protocol: /^https?$/ }).describe("Absolute HTTP or HTTPS URL of the page to process.");

const browserRendering = z
  .boolean()
  .optional()
  .describe(
    "Whether to load the page in a browser: true enables it, false disables it unless required. Omit to try without a browser first and switch automatically if blocked. waitForSelector forces true.",
  );

const timeout = z
  .number()
  .int()
  .min(1)
  .max(330)
  .default(300)
  .describe(
    "Maximum seconds to wait for the page to fully load before the request times out. Increase for slow or complex pages.",
  );

const warmStart = z.boolean().default(false).describe("Warm up session before going directly to the target URL.");

const blockResources = z
  .boolean()
  .default(false)
  .describe("Block images, fonts, and stylesheets from loading. Speeds up scraping and reduces bandwidth usage.");

const waitForSelector = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .optional()
  .describe(
    "Pause until a specific CSS selector or text appears on the page. Useful for content that loads asynchronously after the initial page load. Requires a rendered page. Setting this parameter automatically forces browserRendering to true.",
  );

/** Two letters, sent in lowercase. */
const countryCode = z
  .string()
  .regex(/^[A-Za-z]{2}$/)
  .toLowerCase();

const geoCode = countryCode.optional().describe("Two-letter country code to load the page from, sent in lowercase.");

const maxAge = z
  .number()
  .int()
  .min(0)
  .max(604_800_000)
  .default(0)
  .describe(
    "Return a cached result of the same request when it is newer than the selected age. Set to 0 to always fetch fresh results. A cached result costs the same tokens as the original scrape.",
  );

const maxRetries = z
  .number()
  .int()
  .min(0)
  .optional()
  .describe("Maximum number of retries, as a nonnegative integer. Omit this parameter for no limit.");

const tokenCap = z
  .number()
  .int()
  .min(0)
  .optional()
  .describe(
    "Maximum total tokens the scrape and its retries can use. Automatic retries are bounded by this cap, so the total tokens for a single run stay at or below the value you set. Omit for no limit.",
  );

const cookies = z
  .string()
  .min(1)
  .optional()
  .describe(
    "Cookies to send to the target site, as name=value pairs separated by semicolons (URL-encoded), for pages behind a login session. The gateway sends them as the Cookie header and never forwards the parameter itself. A standard Cookie request header works too; this parameter wins when both are sent. Requests with cookies skip the result cache.",
  );

/** Width and height from 100 to 3840 pixels, zoom from 25 to 300 percent. */
function screenshotSizeInRange(value: string): boolean {
  const size = /^(\d+)x(\d+)(?:-(\d+))?$/.exec(value);
  if (!size) return true;
  const within = (text: string | undefined, min: number, max: number) =>
    text === undefined || (Number(text) >= min && Number(text) <= max);
  return within(size[1], 100, 3840) && within(size[2], 100, 3840) && within(size[3], 25, 300);
}

export const statusInput = z.strictObject({});

export const scrapeHtmlInput = z.strictObject({
  url,
  browserRendering,
  timeout,
  warmStart,
  blockResources,
  waitForSelector,
  geoCode,
  maxAge,
  maxRetries,
  screenshot: z
    .boolean()
    .default(false)
    .describe(
      "Capture a screenshot too (forces browser rendering). Set to true to include a screenshot, or false (default) for none.",
    ),
  tokenCap,
  cookies,
});

export const scrapeMarkdownInput = z.strictObject({
  url,
  browserRendering,
  timeout,
  warmStart,
  blockResources,
  waitForSelector,
  geoCode,
  maxAge,
  maxRetries,
  tokenCap,
  cookies,
});

export const getScreenshotInput = z.strictObject({
  url,
  screenshot: z
    .string()
    .regex(/^(full|top|[0-9]{3,4}x[0-9]{3,4}(-[0-9]{2,3})?)$/)
    .refine(screenshotSizeInRange, "Width and height range from 100 to 3840, zoom from 25 to 300.")
    .default("full")
    .describe(
      "full (default) captures the entire scroll height, top captures the first viewport, or a custom size WIDTHxHEIGHT with optional -ZOOM, e.g. 1280x800 or 1920x1080-75. Width/height 100 to 3840, zoom 25 to 300.",
    ),
  timeout,
  waitForSelector,
  geoCode,
  maxAge,
  maxRetries,
  tokenCap,
  cookies,
});

export const scrapeBrandInput = z.strictObject({ url });

export const scrapeJsonInput = z.strictObject({
  url,
  prompt: z
    .string()
    .min(1)
    .refine((value) => value.trim() !== "", "prompt must be non-empty")
    .default("Extract all data as complete as possible.")
    .describe(
      "Describe the data shape you want back (e.g. fields like title, price, rating). This prompt only parses the scraped content. It cannot instruct the scraper flow itself.",
    ),
  html: z.boolean().default(true).describe("Whether to include the page HTML in the response."),
  browserRendering,
  timeout,
  warmStart,
  blockResources,
  waitForSelector,
  geoCode,
  maxAge,
  maxRetries,
  screenshot: z.boolean().default(false).describe("Whether to include a base64 screenshot in the response."),
  tokenCap,
});

export const webSearchInput = z.strictObject({
  query: z
    .string()
    .trim()
    .min(1)
    .refine((value) => [...value].length <= 1000, "query must be 1 to 1000 characters")
    .describe("Search query text, trimmed before sending, containing 1 to 1000 characters."),
  country: countryCode.optional().describe("Two-letter country code to search from, sent in lowercase."),
  numResults: z
    .number()
    .int()
    .min(10)
    .max(100)
    .default(10)
    .describe("Number of search results to request, as an integer from 10 to 100. Fewer results may be returned."),
});

/** Input of the status tool after validation. */
export type StatusInput = z.infer<typeof statusInput>;
/** Input of the scrapeHtml tool after validation and defaults. */
export type ScrapeHtmlInput = z.infer<typeof scrapeHtmlInput>;
/** Input of the scrapeMarkdown tool after validation and defaults. */
export type ScrapeMarkdownInput = z.infer<typeof scrapeMarkdownInput>;
/** Input of the getScreenshot tool after validation and defaults. */
export type GetScreenshotInput = z.infer<typeof getScreenshotInput>;
/** Input of the scrapeBrand tool after validation. */
export type ScrapeBrandInput = z.infer<typeof scrapeBrandInput>;
/** Input of the scrapeJson tool after validation and defaults. */
export type ScrapeJsonInput = z.infer<typeof scrapeJsonInput>;
/** Input of the webSearch tool after validation and defaults. */
export type WebSearchInput = z.infer<typeof webSearchInput>;
