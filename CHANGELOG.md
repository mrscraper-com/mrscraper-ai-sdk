# Changelog

All notable changes to `@mrscraper/ai-sdk` are documented here. The project
follows [Semantic Versioning](https://semver.org/).

## 0.5.0 - 2026-12-01

- Tools, inputs, and requests follow MrScraper's Standard Service Reference
  v1.3 (30 November 2026), like MrScraper MCP server 0.7.0. Tool names are
  unchanged; every tool and input description uses the reference's text.
- Inputs with a default are always sent, with the default when the model
  leaves them out: `timeout` (300), `warmStart` and `blockResources` (false),
  `maxAge` (0), `screenshot` (false on `scrapeHtml` and `scrapeJson`, `full` on
  `getScreenshot`), `prompt` ("Extract all data as complete as possible.") and
  `html` (true) on `scrapeJson`, and `numResults` (10) on `webSearch`. 0.4
  sent `timeout`, `warmStart`, `blockResources`, `prompt`, and `numResults`
  only when set. `browserRendering`, `waitForSelector`, `geoCode`,
  `maxRetries`, `tokenCap`, `cookies`, and `country` are still sent only when
  set.
- Breaking: `scrapeHtml` `screenshot` is a boolean (was `full`, `top`, or
  `<width>x<height>[-<zoom>]`). True captures a screenshot, sends
  `browserRendering=true`, and returns JSON with `html` and `screenshot`.
  Custom screenshot sizes stay on `getScreenshot`.
- `waitForSelector` sends `browserRendering=true`, also when the model sets
  `browserRendering` to false.
- New inputs: `tokenCap` (integer, 0 or more) on `scrapeHtml`,
  `scrapeMarkdown`, `getScreenshot`, and `scrapeJson`; `cookies` (name=value
  pairs separated by semicolons, sent as given) on `scrapeHtml`,
  `scrapeMarkdown`, and `getScreenshot`.
- Query fields are sent in the reference's order, for example `scrapeHtml`:
  `url`, `html`, `markdown`, `browserRendering`, `timeout`, `warmStart`,
  `blockResources`, `waitForSelector`, `geoCode`, `saveResult`, `tokenCap`,
  `maxAge`, `maxRetries`, `screenshot`, `cookies`. The schemas list inputs in
  the reference's order too (changed on `scrapeMarkdown`, `getScreenshot`, and
  `scrapeJson`).
- The HTTP deadline of the page tools stays `timeout` plus 30 seconds (330 by
  default).

## 0.4.0 - 2026-11-24

- Inputs follow MrScraper's API reference and integration parameter spec.
  Tool names are unchanged; the `scrapeHtml`, `scrapeMarkdown`, and
  `getScreenshot` descriptions and every page input description use the new
  text.
- Removed inputs: `super`, `proxy`, `proxyCountry`, `waitUntil`,
  `returnCookie`, and `saveResult` on the page tools, `html` on
  `scrapeMarkdown`, and `html` and `markdown` on `getScreenshot`. Tool calls
  that set them are rejected.
- Inputs are sent only when the model sets them, so the API's defaults apply:
  `timeout`, `geoCode`, `browserRendering`, `warmStart`, `blockResources`,
  `waitForSelector`, `maxRetries`, `prompt`, `country`, and `numResults`. 0.3
  always sent `timeout=300`, `geoCode=us`, `proxyCountry=us`, `super=false`,
  `waitUntil=domcontentloaded`, `browserRendering=false`, and more; the API
  now switches to a browser on its own when `browserRendering` is left out
  and a page blocks the first attempt.
- The four page tools always send `saveResult=true` and send `maxAge=0` unless
  `maxAge` (new, 0 to 604800000 ms) is set. `timeout` accepts 1 to 330.
- `scrapeHtml` takes `screenshot` (`full`, `top`, or `<width>x<height>` with
  an optional `-<zoom>`) and sends it to the model as an image part.
  `getScreenshot` accepts the same custom sizes, and its request no longer asks
  for HTML. `scrapeMarkdown` no longer asks for HTML. `scrapeJson` takes
  `waitForSelector`, `warmStart`, and `blockResources`, and its `html` input
  defaults to true.
- `webSearch` sends `country` and `numResults` only when set.
- The tools call the MrScraper API with `fetch` instead of `@mrscraper/sdk` 6,
  which always sent the removed and defaulted values; the dependency is
  removed. `MrScraperError`, `MrScraperResponse`, `PageData`,
  `WebSearchResponse`, and `WebSearchResult` are now exported by this package.
  Credential response headers are removed from every result (0.3: `status`
  only), and a timeout reports `Request timed out after N seconds`.

## 0.3.0 - 2026-11-20

- The tools follow the MrScraper Integrations Standard, which MrScraper MCP
  server 0.5.0 also uses. `mrscraperTools()` returns seven tools under the
  Node SDK and MCP names: `status`, `scrapeHtml`, `scrapeMarkdown`,
  `getScreenshot`, `scrapeBrand`, `scrapeJson`, and `webSearch`. Tool
  descriptions and input names, defaults, and descriptions are the standard
  ones. Inputs a tool does not define are rejected.
- Built on `@mrscraper/sdk` 6 (was 5). Every tool sends a `GET`; `scrapeJson`
  switches to `POST` when the encoded URL exceeds 8,000 characters.
- `scraperAPI` (`scraperApiTool()`) is removed. Use `scrapeHtml`,
  `scrapeMarkdown`, or `getScreenshot`. Browser rendering is off unless
  `browserRendering` is true (screenshots always render), and the page
  timeout defaults to 300 seconds (was 120).
- New tools: `scrapeBrand` (`scrapeBrandTool()`) and `scrapeJson`
  (`scrapeJsonTool()`).
- `webSearch` takes `query`, `country`, and `numResults`. `region` is removed,
  and a search results URL is no longer read for its `q` parameter. The tool
  calls the SDK's `webSearch` instead of posting to the endpoint itself.
- `status` (`statusTool()`, was `accountStatusTool()`) returns the raw account
  status API response instead of a usage summary.
- Every tool returns the SDK's response envelope, `{ status_code, data,
  headers }`, with the API response body in `data`. The `PageResult`,
  `PageFormat`, `SearchResult`, `SearchResultItem`, `ScraperApiInput`, and
  `AccountSummary` types are removed. Each tool has an input type, such as
  `ScrapeHtmlInput`, and `MrScraperResponse`, `PageData`, `WebSearchResponse`,
  and `WebSearchResult` are re-exported from the SDK.
- Screenshots from `getScreenshot`, and from `scrapeJson` when requested,
  still reach the model as image parts.

## 0.2.1 - 2026-11-16

- `scraperAPI` now loads pages with `GET`. It uses `@mrscraper/sdk` 5, whose
  `scraper_api` puts the page URL and retry options in the query string and
  sends no body. 0.2.0 used `@mrscraper/sdk` 3.1, which sent a POST with a
  JSON body. The Scraper API passes a request body on to the target site, so
  sites received a POST, and many refused it.
- Tool names, inputs, and outputs are unchanged.

## 0.2.0 - 2026-11-02

- `webSearch` now calls MrScraper's new web search endpoint (the `websearch`
  action on `https://api.mrscraper.com`) instead of the SDK's `web_search`.
  Errors are still `MrScraperError` with the key redacted.
- Inputs: `query`, `region` (two-letter country, default `us`), and the new
  `numResults` (10 to 100, default 10). `language` and `page` are removed
  because the new endpoint doesn't support them.
- Output: `{ query, results }`, each result with `rank`, `title`, `link`,
  `description`, and `source`. `peopleAlsoAsk` and `nextPage` are removed for
  the same reason.

## 0.1.1 - 2026-10-29

- Reworded search as web search in the package description, keywords,
  README, tool description, and type comments. Tool names, inputs, and outputs
  are unchanged.

## 0.1.0 - 2026-10-22

- Initial release: `scraperAPI`, `webSearch`, and `status` tools for AI SDK 7,
  built on `@mrscraper/sdk`. Screenshots reach the model as image parts.
