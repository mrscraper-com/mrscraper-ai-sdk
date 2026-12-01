# MrScraper tools for the AI SDK

[MrScraper](https://mrscraper.com) tools for the [Vercel AI SDK](https://ai-sdk.dev):
retrieve public web pages as HTML, Markdown, or screenshots, extract brand
details and structured JSON, search the web, and check your MrScraper account
status.

## Overview

The seven MrScraper services as AI SDK tools, with the same names and
descriptions as the [MrScraper MCP server](https://github.com/mrscraper-com/mrscraper-mcp).
Inputs follow the [API Reference](https://docs.mrscraper.com/docs/api/overview).
The tools call the MrScraper API directly with `fetch`; besides the `ai` and
`zod` peer dependencies, the package has no dependencies.

| Tool | Factory | Description |
| --- | --- | --- |
| `status` | `statusTool()` | Return the raw account status API response without summarizing, redacting body fields, or adding calculated fields. |
| `scrapeHtml` | `scrapeHtmlTool()` | Retrieve the raw HTML of a page. Browser rendering is optional. |
| `scrapeMarkdown` | `scrapeMarkdownTool()` | Retrieve a page as clean Markdown. Browser rendering is optional. |
| `getScreenshot` | `getScreenshotTool()` | Capture a base64 PNG screenshot of the full page, the first viewport, or a custom viewport. Browser rendering is always enabled. |
| `scrapeBrand` | `scrapeBrandTool()` | Extract a website's colors, typography, logos, and social links as JSON. |
| `scrapeJson` | `scrapeJsonTool()` | Extract structured JSON from a page using a natural-language prompt. |
| `webSearch` | `webSearchTool()` | Search the web and return ranked results with titles, URLs, descriptions, and sources. |

`mrscraperTools()` returns all seven, keyed by tool name.

## Installation

```bash
npm install @mrscraper/ai-sdk ai zod
```

Requires AI SDK 7 and Node.js 18 or later.

## Authentication

Get an API key at [app.mrscraper.com/api-tokens](https://app.mrscraper.com/api-tokens)
and set it as `MRSCRAPER_API_KEY`, or pass `apiKey` to `mrscraperTools()` or a
tool factory. The tools use `apiKey`, then `MRSCRAPER_API_KEY`, then
`MRSCRAPER_API_TOKEN`. The key is sent in request headers. It is not a tool
input, so the model never sees it.

## Quickstart

```ts
import { generateText, isStepCount } from "ai";
import { mrscraperTools } from "@mrscraper/ai-sdk";

const { text } = await generateText({
  model: "openai/gpt-5",
  prompt: "Read https://example.com as Markdown and summarize it in two sentences.",
  tools: mrscraperTools(),
  stopWhen: isStepCount(5),
});

console.log(text);
```

Pick individual tools when you only need some of them:

```ts
import { scrapeMarkdownTool, webSearchTool } from "@mrscraper/ai-sdk";

const tools = {
  scrapeMarkdown: scrapeMarkdownTool({ apiKey: process.env.MRSCRAPER_API_KEY }),
  webSearch: webSearchTool(),
};
```

Examples use `example.com` as the sample target. Replace it for your use case.
Live scraping and search calls consume account quota.

## Page controls

`scrapeHtml`, `scrapeMarkdown`, `getScreenshot`, and `scrapeJson` load a page
and share these inputs. An input with a default is always sent, with its
default when the model leaves it out. An input without a default is sent only
when the model sets it. Every request from these four tools also sends
`saveResult=true`, so its result appears in the Result tab of your MrScraper
dashboard.

| Parameter | Type | Default | Tools | Description |
| --- | --- | --- | --- | --- |
| `url` | string | Required | all four | Absolute HTTP or HTTPS URL of the page to process. |
| `browserRendering` | boolean | Not sent | all but `getScreenshot` | Whether to load the page in a browser: true enables it, false disables it unless required. Omit to try without a browser first and switch automatically if blocked. waitForSelector forces true. |
| `timeout` | integer, 1 to 330 | `300` | all four | Maximum seconds to wait for the page to fully load before the request times out. Increase for slow or complex pages. |
| `warmStart` | boolean | `false` | all but `getScreenshot` | Warm up session before going directly to the target URL. |
| `blockResources` | boolean | `false` | all but `getScreenshot` | Block images, fonts, and stylesheets from loading. Speeds up scraping and reduces bandwidth usage. |
| `waitForSelector` | string, 1 to 500 characters | Not sent | all four | Pause until a specific CSS selector or text appears on the page. Useful for content that loads asynchronously after the initial page load. Requires a rendered page. Setting this parameter automatically forces browserRendering to true. |
| `geoCode` | string, two letters | Not sent | all four | Two-letter country code to load the page from, sent in lowercase. |
| `maxAge` | integer (milliseconds), 0 to 604800000 | `0` | all four | Return a cached result of the same request when it is newer than the selected age. Set to 0 to always fetch fresh results. A cached result costs the same tokens as the original scrape. |
| `maxRetries` | integer, 0 or more | Not sent | all four | Maximum number of retries, as a nonnegative integer. Omit this parameter for no limit. |
| `tokenCap` | integer, 0 or more | Not sent | all four | Maximum total tokens the scrape and its retries can use. Automatic retries are bounded by this cap, so the total tokens for a single run stay at or below the value you set. Omit for no limit. |
| `cookies` | string | Not sent | all but `scrapeJson` | Cookies to send to the target site, as name=value pairs separated by semicolons (URL-encoded), for pages behind a login session. The gateway sends them as the Cookie header and never forwards the parameter itself. A standard Cookie request header works too; this parameter wins when both are sent. Requests with cookies skip the result cache. |

Setting `waitForSelector` sends `browserRendering=true`, even when
`browserRendering` is false. `cookies` is sent as given, for example
`cookies=cookie_name%3Dvalue` after query encoding. The HTTP request allows
`timeout` plus 30 seconds (330 seconds by default).

## Service reference

### Status

Tool `status`, factory `statusTool()`.

Return the raw account status API response without summarizing, redacting body fields, or adding calculated fields.

This service takes no inputs. The request is
`GET https://api.app.mrscraper.com/api/v1/subscription-accounts`, with a fixed
HTTP deadline of 600 seconds.

Response: The API body contains message and data. Account details remain
nested in data, including subscriptionItem and scraperAllowance. The response
envelope therefore exposes account details at data.data. Sensitive response
headers are removed.

### Scrape HTML

Tool `scrapeHtml`, factory `scrapeHtmlTool()`.

Retrieve the raw HTML of a page. Browser rendering is optional.

Inputs, in order: `url`, `browserRendering`, `timeout`, `warmStart`,
`blockResources`, `waitForSelector`, `geoCode`, `maxAge`, `maxRetries`,
`screenshot`, `tokenCap`, `cookies` (see [Page controls](#page-controls)),
where:

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `screenshot` | boolean | `false` | Capture a screenshot too (forces browser rendering). Set to true to include a screenshot, or false (default) for none. |

Query fields, in order: `url`, `html=true`, `markdown=false`,
`browserRendering`, `timeout`, `warmStart`, `blockResources`,
`waitForSelector`, `geoCode`, `saveResult=true`, `tokenCap`, `maxAge`,
`maxRetries`, `screenshot`, `cookies`. `browserRendering` is sent as set, and
as `true` when `waitForSelector` is set or `screenshot` is true.

Example input and the request it sends:

```json
{
  "url": "https://example.com",
  "browserRendering": true,
  "warmStart": true,
  "waitForSelector": "body",
  "timeout": 120,
  "tokenCap": 20,
  "cookies": "cookie_name=value"
}
```

```text
GET https://api.mrscraper.com/?url=https%3A%2F%2Fexample.com&html=true&markdown=false&browserRendering=true&timeout=120&warmStart=true&blockResources=false&waitForSelector=body&saveResult=true&tokenCap=20&maxAge=0&screenshot=false&cookies=cookie_name%3Dvalue
```

Response: HTML text. With `screenshot` true, JSON with `html` and a base64
`screenshot`.

### Scrape Markdown

Tool `scrapeMarkdown`, factory `scrapeMarkdownTool()`.

Retrieve a page as clean Markdown. Browser rendering is optional.

Inputs, in order: `url`, `browserRendering`, `timeout`, `warmStart`,
`blockResources`, `waitForSelector`, `geoCode`, `maxAge`, `maxRetries`,
`tokenCap`, `cookies` (see [Page controls](#page-controls)).

Query fields, in order: `url`, `markdown=true`, `html=false`,
`screenshot=false`, `browserRendering`, `timeout`, `warmStart`,
`blockResources`, `waitForSelector`, `geoCode`, `saveResult=true`,
`tokenCap`, `maxAge`, `maxRetries`, `cookies`.

Example input and the request it sends:

```json
{
  "url": "https://example.com",
  "geoCode": "GB",
  "maxAge": 86400000
}
```

```text
GET https://api.mrscraper.com/?url=https%3A%2F%2Fexample.com&markdown=true&html=false&screenshot=false&timeout=300&warmStart=false&blockResources=false&geoCode=gb&saveResult=true&maxAge=86400000
```

Response: Markdown text.

### Get screenshot

Tool `getScreenshot`, factory `getScreenshotTool()`.

Capture a base64 PNG screenshot of the full page, the first viewport, or a custom viewport. Browser rendering is always enabled.

Inputs, in order: `url`, `screenshot`, `timeout`, `waitForSelector`,
`geoCode`, `maxAge`, `maxRetries`, `tokenCap`, `cookies` (see
[Page controls](#page-controls)), where:

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `screenshot` | string: `full`, `top`, or `WIDTHxHEIGHT[-ZOOM]` | `"full"` | full (default) captures the entire scroll height, top captures the first viewport, or a custom size WIDTHxHEIGHT with optional -ZOOM, e.g. 1280x800 or 1920x1080-75. Width/height 100 to 3840, zoom 25 to 300. |

Query fields, in order: `url`, `screenshot`, `html=false`, `markdown=false`,
`browserRendering=true`, `timeout`, `waitForSelector`, `geoCode`,
`saveResult=true`, `tokenCap`, `maxAge`, `maxRetries`, `cookies`.

Example input and the request it sends:

```json
{
  "url": "https://example.com",
  "screenshot": "1920x1080-75"
}
```

```text
GET https://api.mrscraper.com/?url=https%3A%2F%2Fexample.com&screenshot=1920x1080-75&html=false&markdown=false&browserRendering=true&timeout=300&saveResult=true&maxAge=0
```

Response: JSON with the base64 PNG in `screenshot` and the page `html` (the
API includes the HTML although `html=false` is sent).

### Scrape brand

Tool `scrapeBrand`, factory `scrapeBrandTool()`.

Extract a website's colors, typography, logos, and social links as JSON.

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | string | Required | Absolute HTTP or HTTPS URL of the page to process. |

The request is
`GET https://api.mrscraper.com/?action=brand-scraping&url=…&bundle=none`, with
a fixed HTTP deadline of 120 seconds. Page controls are not accepted.

Response: The API body contains message and a data object with job_id,
status, url, final_url, brand, and error. Brand details are available at
data.data.brand in the response envelope.

### Scrape JSON

Tool `scrapeJson`, factory `scrapeJsonTool()`.

Extract structured JSON from a page using a natural-language prompt.

Inputs, in order: `url`, `prompt`, `html`, `browserRendering`, `timeout`,
`warmStart`, `blockResources`, `waitForSelector`, `geoCode`, `maxAge`,
`maxRetries`, `screenshot`, `tokenCap` (see [Page controls](#page-controls);
`cookies` is not accepted), where:

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `prompt` | string | `"Extract all data as complete as possible."` | Describe the data shape you want back (e.g. fields like title, price, rating). This prompt only parses the scraped content. It cannot instruct the scraper flow itself. |
| `html` | boolean | `true` | Whether to include the page HTML in the response. |
| `screenshot` | boolean | `false` | Whether to include a base64 screenshot in the response. |

Query fields, in order: `url`, `prompt`, `agent=general`, `html`,
`browserRendering`, `timeout`, `warmStart`, `blockResources`,
`waitForSelector`, `geoCode`, `saveResult=true`, `tokenCap`, `maxAge`,
`maxRetries`, `screenshot`. The request is a GET. If its URL would exceed
8,000 characters, it switches to POST with `url`, `prompt`, and `agent` in a
JSON body; the other fields stay in the query.

Example input and the request it sends:

```json
{
  "url": "https://example.com",
  "prompt": "Extract the first 2 items with title and price.",
  "html": false
}
```

```text
GET https://api.mrscraper.com/?url=https%3A%2F%2Fexample.com&prompt=Extract+the+first+2+items+with+title+and+price.&agent=general&html=false&timeout=300&warmStart=false&blockResources=false&saveResult=true&maxAge=0&screenshot=false
```

Response: Extraction results are in the API body's data field, plus `html`
unless it is false and `screenshot` when it is true.

### Web search

Tool `webSearch`, factory `webSearchTool()`.

Search the web and return ranked results with titles, URLs, descriptions, and sources.

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `query` | string, 1 to 1000 characters after trimming | Required | Search query text, trimmed before sending, containing 1 to 1000 characters. |
| `country` | string, two letters | Not sent | Two-letter country code to search from, sent in lowercase. |
| `numResults` | integer, 10 to 100 | `10` | Number of search results to request, as an integer from 10 to 100. Fewer results may be returned. |

Query fields, in order: `action=websearch`, `query`, `country`, `numResults`.
The HTTP deadline is fixed at 120 seconds.

Example input and the request it sends:

```json
{
  "query": "site:example.com documentation",
  "country": "ID",
  "numResults": 20
}
```

```text
GET https://api.mrscraper.com/?action=websearch&query=site%3Aexample.com+documentation&country=id&numResults=20
```

Response: The API body contains success, message, a data array, and
tokenUsage. Each result includes rank, title, url, description, and source.

## Response format

Each tool returns the response envelope (`MrScraperResponse`) containing
`status_code`, `data`, and `headers`. The `data` field contains the API
response body; its field names are not converted. Credential headers are
removed. Status preserves the complete body without adding summary fields.

```json
{
  "status_code": 200,
  "data": "<html><body>Example page content...</body></html>",
  "headers": {
    "content-type": "text/html; charset=utf-8"
  }
}
```

The AI SDK sends tool results to the model as JSON. `getScreenshot`, and
`scrapeHtml` or `scrapeJson` when a screenshot is requested, send the base64
screenshot as an image part instead, so a screenshot costs image tokens rather
than hundreds of thousands of text tokens. Your code still receives the base64
string in `data.screenshot`.

## Error handling

Authentication, HTTP, network, and timeout failures throw `MrScraperError`,
exported by this package, with the API key redacted. Its `status` property is
the HTTP status when available. The AI SDK reports a thrown error to the model
as a tool error. Inputs that do not match a tool's schema, including fields
the tool does not define, are rejected before any request.

## Integration features

### Configuration

`mrscraperTools()` and each factory accept `{ apiKey }`. TypeScript exports
include `MrScraperToolOptions`, `MrScraperError`, an input type per tool
(`StatusInput`, `ScrapeHtmlInput`, `ScrapeMarkdownInput`, `GetScreenshotInput`,
`ScrapeBrandInput`, `ScrapeJsonInput`, `WebSearchInput`), and the response
types `MrScraperResponse`, `PageData`, `WebSearchResponse`, and
`WebSearchResult`.

### Data and permissions

The tools send target URLs, search queries, and request options to MrScraper's
API, including any `cookies`, which go on to the target site. Page results are
saved to your MrScraper dashboard. Use the tools only for public or otherwise
authorized content, and follow the target site's terms. See the
[Privacy Policy](https://mrscraper.com/privacy-policy) and
[Acceptable Use Policy](https://mrscraper.com/acceptable-use-policy).

### Links

- Documentation: https://docs.mrscraper.com/docs/integrations/vercel-ai-sdk
- MrScraper MCP server (for MCP clients): https://github.com/mrscraper-com/mrscraper-mcp
- Support: support@mrscraper.com

## Development and testing

The automated suite stubs `fetch` and makes no API calls.

```bash
npm ci
npm run typecheck
npm test
npm run build
npm pack --dry-run
```

## License

[MIT](LICENSE)
