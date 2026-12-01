import { asSchema, type Tool } from "ai";
import { describe, expect, it } from "vitest";

import { mrscraperTools } from "../src/index.js";

// Descriptions copied from MrScraper's Standard Service Reference v1.3 (2026-11-30).
const parameters: Record<
  string,
  { name?: string; description: string; schema: Record<string, unknown>; default?: unknown }
> = {
  url: {
    description: "Absolute HTTP or HTTPS URL of the page to process.",
    schema: { type: "string", format: "uri" },
  },
  browserRendering: {
    description:
      "Whether to load the page in a browser: true enables it, false disables it unless required. Omit to try without a browser first and switch automatically if blocked. waitForSelector forces true.",
    schema: { type: "boolean" },
  },
  timeout: {
    description:
      "Maximum seconds to wait for the page to fully load before the request times out. Increase for slow or complex pages.",
    schema: { type: "integer", minimum: 1, maximum: 330 },
    default: 300,
  },
  warmStart: {
    description: "Warm up session before going directly to the target URL.",
    schema: { type: "boolean" },
    default: false,
  },
  blockResources: {
    description: "Block images, fonts, and stylesheets from loading. Speeds up scraping and reduces bandwidth usage.",
    schema: { type: "boolean" },
    default: false,
  },
  waitForSelector: {
    description:
      "Pause until a specific CSS selector or text appears on the page. Useful for content that loads asynchronously after the initial page load. Requires a rendered page. Setting this parameter automatically forces browserRendering to true.",
    schema: { type: "string", minLength: 1, maxLength: 500 },
  },
  geoCode: {
    description: "Two-letter country code to load the page from, sent in lowercase.",
    schema: { type: "string", pattern: "^[A-Za-z]{2}$" },
  },
  maxAge: {
    description:
      "Return a cached result of the same request when it is newer than the selected age. Set to 0 to always fetch fresh results. A cached result costs the same tokens as the original scrape.",
    schema: { type: "integer", minimum: 0, maximum: 604800000 },
    default: 0,
  },
  maxRetries: {
    description: "Maximum number of retries, as a nonnegative integer. Omit this parameter for no limit.",
    schema: { type: "integer", minimum: 0 },
  },
  htmlScreenshot: {
    name: "screenshot",
    description:
      "Capture a screenshot too (forces browser rendering). Set to true to include a screenshot, or false (default) for none.",
    schema: { type: "boolean" },
    default: false,
  },
  screenshotArea: {
    name: "screenshot",
    description:
      "full (default) captures the entire scroll height, top captures the first viewport, or a custom size WIDTHxHEIGHT with optional -ZOOM, e.g. 1280x800 or 1920x1080-75. Width/height 100 to 3840, zoom 25 to 300.",
    schema: { type: "string", pattern: "^(full|top|[0-9]{3,4}x[0-9]{3,4}(-[0-9]{2,3})?)$" },
    default: "full",
  },
  jsonScreenshot: {
    name: "screenshot",
    description: "Whether to include a base64 screenshot in the response.",
    schema: { type: "boolean" },
    default: false,
  },
  tokenCap: {
    description:
      "Maximum total tokens the scrape and its retries can use. Automatic retries are bounded by this cap, so the total tokens for a single run stay at or below the value you set. Omit for no limit.",
    schema: { type: "integer", minimum: 0 },
  },
  cookies: {
    description:
      "Cookies to send to the target site, as name=value pairs separated by semicolons (URL-encoded), for pages behind a login session. The gateway sends them as the Cookie header and never forwards the parameter itself. A standard Cookie request header works too; this parameter wins when both are sent. Requests with cookies skip the result cache.",
    schema: { type: "string", minLength: 1 },
  },
  prompt: {
    description:
      "Describe the data shape you want back (e.g. fields like title, price, rating). This prompt only parses the scraped content. It cannot instruct the scraper flow itself.",
    schema: { type: "string", minLength: 1 },
    default: "Extract all data as complete as possible.",
  },
  html: {
    description: "Whether to include the page HTML in the response.",
    schema: { type: "boolean" },
    default: true,
  },
  query: {
    description: "Search query text, trimmed before sending, containing 1 to 1000 characters.",
    schema: { type: "string", minLength: 1 },
  },
  country: {
    description: "Two-letter country code to search from, sent in lowercase.",
    schema: { type: "string", pattern: "^[A-Za-z]{2}$" },
  },
  numResults: {
    description: "Number of search results to request, as an integer from 10 to 100. Fewer results may be returned.",
    schema: { type: "integer", minimum: 10, maximum: 100 },
    default: 10,
  },
};

// Tool descriptions and inputs, in the order of the spec's parameter tables.
const services: Record<string, { description: string; parameters: string[]; required: string[] }> = {
  status: {
    description:
      "Return the raw account status API response without summarizing, redacting body fields, or adding calculated fields.",
    parameters: [],
    required: [],
  },
  scrapeHtml: {
    description: "Retrieve the raw HTML of a page. Browser rendering is optional.",
    parameters: [
      "url",
      "browserRendering",
      "timeout",
      "warmStart",
      "blockResources",
      "waitForSelector",
      "geoCode",
      "maxAge",
      "maxRetries",
      "htmlScreenshot",
      "tokenCap",
      "cookies",
    ],
    required: ["url"],
  },
  scrapeMarkdown: {
    description: "Retrieve a page as clean Markdown. Browser rendering is optional.",
    parameters: [
      "url",
      "browserRendering",
      "timeout",
      "warmStart",
      "blockResources",
      "waitForSelector",
      "geoCode",
      "maxAge",
      "maxRetries",
      "tokenCap",
      "cookies",
    ],
    required: ["url"],
  },
  getScreenshot: {
    description:
      "Capture a base64 PNG screenshot of the full page, the first viewport, or a custom viewport. Browser rendering is always enabled.",
    parameters: [
      "url",
      "screenshotArea",
      "timeout",
      "waitForSelector",
      "geoCode",
      "maxAge",
      "maxRetries",
      "tokenCap",
      "cookies",
    ],
    required: ["url"],
  },
  scrapeBrand: {
    description: "Extract a website's colors, typography, logos, and social links as JSON.",
    parameters: ["url"],
    required: ["url"],
  },
  scrapeJson: {
    description: "Extract structured JSON from a page using a natural-language prompt.",
    parameters: [
      "url",
      "prompt",
      "html",
      "browserRendering",
      "timeout",
      "warmStart",
      "blockResources",
      "waitForSelector",
      "geoCode",
      "maxAge",
      "maxRetries",
      "jsonScreenshot",
      "tokenCap",
    ],
    required: ["url"],
  },
  webSearch: {
    description: "Search the web and return ranked results with titles, URLs, descriptions, and sources.",
    parameters: ["query", "country", "numResults"],
    required: ["query"],
  },
};

describe("mrscraperTools", () => {
  const tools = mrscraperTools({ apiKey: "atk_testtesttesttest" });

  it("returns the seven tools under their MCP names", () => {
    expect(Object.keys(tools)).toEqual(Object.keys(services));
  });

  it.each(Object.entries(services))("%s has the spec's description and inputs", async (name, service) => {
    const tool: Tool = tools[name as keyof typeof tools];
    expect(tool.description).toBe(service.description);
    const schema = await asSchema(tool.inputSchema).jsonSchema;
    const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
    expect(Object.keys(properties)).toEqual(service.parameters.map((key) => parameters[key]!.name ?? key));
    expect(schema.required ?? []).toEqual(service.required);
    expect(schema.additionalProperties).toBe(false);
    for (const key of service.parameters) {
      const parameter = parameters[key]!;
      const property = properties[parameter.name ?? key]!;
      expect(property, key).toMatchObject({ description: parameter.description, ...parameter.schema });
      expect(property.default, key).toEqual(parameter.default);
    }
  });
});
