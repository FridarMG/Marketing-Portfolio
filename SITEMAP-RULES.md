# XML Sitemap Maintenance Rules

## Purpose and scope

These rules apply to every agent working on fridargichuki.com. Follow them whenever creating, publishing, updating, removing, redirecting or changing the indexability of a page. Maintain the existing sitemap at `https://fridargichuki.com/sitemap.xml` in the same change set as the affected content.

## Sitemap structure

Preserve the existing XML namespace and formatting. An XML declaration is optional. Each entry should follow this structure:

``` xml
<url>
  <loc>https://fridargichuki.com/resources/example</loc>
  <lastmod>2027-01-01</lastmod>
  <changefreq>monthly</changefreq>
  <priority>0.7</priority>
</url>
```

The URL and date above are illustrative, not actual content records. Use UTF-8 and valid XML escaping. Do not add example URLs to the live sitemap.

## When creating a page

1.  Determine the final production canonical URL and page type.
2.  Add an entry when the page is approved for publication, indexable and intended to return HTTP 200. Do not add drafts or unpublished content.
3.  Set `lastmod` to the actual initial publication date, using `YYYY-MM-DD`.
4.  Assign `changefreq` and `priority` using the defaults below.
5.  Update affected directory or category dates if their substantive content changes.
6.  Ensure the sitemap change is deployed alongside the page.

## When updating a page

Locate its existing entry using the canonical URL. Do not create a duplicate. Update `lastmod` to the actual date of a meaningful change, such as revised main content, pricing, research, statistics, significant internal links or structured data. Keep publication dates unchanged. Where applicable, keep sitemap dates consistent with visible update dates and structured data.

Do not change `lastmod` for minor typo corrections, cosmetic styling, routine deployments, build timestamps, copyright changes or unrelated edits. Never reset all dates to the current date. Preserve existing accurate dates. For historical pages with no reliable modification date, omit `lastmod` until a date can be established from reliable records; do not invent dates.

## Definition of a meaningful change

A meaningful change is a substantive modification to a page's primary content, factual information, search metadata, structured data, informative media or relevant links. Update `lastmod` when a change materially affects the information presented to users or search engines.

### Changes that warrant updating lastmod

- Rewriting an introduction or substantive content section.
- Adding or removing substantive sections, headings or FAQs.
- Materially updating the meta title, meta description or H1.
- Updating pricing, services, factual information, research, statistics or findings.
- Adding, replacing or removing significant internal links or external references.
- Adding or materially updating structured data.
- Adding or updating informative images, charts, videos or comparison tables.
- Updating a featured image when it materially changes the information presented.
- Adding or removing published content from a directory or category page, where its substantive content changes.

### Changes that do not warrant updating lastmod

- Minor spelling, punctuation or typographical corrections.
- Changes to fonts, colours, margins, padding or cosmetic layout.
- CSS optimisation, SVG sprite changes, asset preloading or JavaScript minification.
- Image compression that does not change the information presented.
- Hosting, caching or other infrastructure changes.
- Copyright year changes, routine builds or deployments.
- HTML source formatting or unrelated file changes.
- URL-only changes, including removing trailing slashes, without a meaningful content change.

Assess changes individually for each affected page. Never update all sitemap modification dates simply because a shared component, stylesheet or deployment has changed. A shared component change that materially changes page information should be assessed for each affected page.

Do not apply an arbitrary word count or percentage threshold. A single important factual correction or pricing change may qualify. When uncertain, report the change and request clarification rather than automatically updating the modification date.

These are editorial maintenance rules for this website, not a claim that Google requires every listed change to trigger a new modification date.

## When removing, redirecting or unpublishing a page

Remove entries for deleted, redirected, unpublished or noindex pages. When a URL changes, replace the old entry with the final indexable canonical destination, avoiding duplicates. Preserve the content modification date for a URL-only change unless the content itself has meaningfully changed. Verify permanent redirects separately. Never include redirecting URLs.

## URL conventions

-   Production hostname: `https://fridargichuki.com`.
-   Homepage: `https://fridargichuki.com/`.
-   All other page URLs: no trailing slash, consistent with the current site convention.
-   Include only final, self-canonical, indexable production URLs intended to return HTTP 200.
-   Exclude staging URLs, drafts, error pages, duplicate URLs, noncanonical URLs and the XML sitemap itself.
-   Include the HTML sitemap only if it is an indexable canonical page.
-   Do not change routing, canonical tags or redirect policies merely to satisfy the sitemap. Report conflicts for review.

## Page type defaults

  Page type                      Priority Change frequency
  ---------------------------- ---------- ------------------
  Homepage                            1.0 weekly
  Service pages                       0.9 monthly
  Industry landing pages              0.9 monthly
  Case study directory                0.8 monthly
  Individual case studies             0.8 monthly
  Resources directory                 0.8 weekly
  Blog directory                      0.8 weekly
  Research reports                    0.8 monthly
  Tools and calculators               0.8 monthly
  Standard articles                   0.7 monthly
  Comparison articles                 0.7 monthly
  Topic and category pages            0.7 weekly
  HTML sitemap                        0.5 weekly
  Legal and disclosure pages          0.3 yearly

These are proposed organisational defaults, not Google ranking signals. Google ignores `priority` and `changefreq`. Preserve intentional page-specific overrides. Accurate `lastmod` values are more important than these optional fields.

## Repository workflow

Inspect the existing sitemap implementation before editing. If the sitemap is maintained directly, edit the existing XML source. If it is generated, update its source metadata or generator instead and regenerate the output using the existing build process. Do not create a second sitemap system, add dependencies or change hosting configuration without approval.

Keep entries in a stable order and avoid unrelated formatting changes. Preserve the sitemap declaration in robots.txt and staging crawler restrictions.

## Validation before completion

-   Validate XML syntax and namespace.
-   Confirm no duplicate URLs or invalid/future modification dates.
-   Confirm each affected entry matches the intended production canonical URL and indexing directives.
-   Verify affected routes return HTTP 200 without redirects on the appropriate test deployment; staging crawler restrictions must remain intact.
-   Verify the sitemap endpoint returns HTTP 200 and an XML content type after deployment.
-   Report any checks that could not be performed; never claim an unverified check passed.

## Completion report

For each content change, report sitemap entries added, updated or removed, modification dates changed, validation results and unresolved issues. If no sitemap change is needed, state why. Do not deploy to production without the user's approval under the existing staging workflow.

## Persistent agent instructions

Add the following instruction to the repository root `AGENTS.md`, preserving existing instructions:

> Before creating, updating, publishing, removing or redirecting any page, read and follow SITEMAP-RULES.md. Maintain the sitemap or its generation source in the same change set and report validation results.

Keep this document in the repository root. A standalone Markdown file is not guaranteed to be read automatically by Codex unless referenced by its applicable agent instructions.
