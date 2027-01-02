
# Marketing-Portfolio

Professional portfolio showcasing SEO, digital marketing strategy, demand generation, conversion optimisation and selected case studies.

## Canonical URL architecture

Production uses HTTPS, the non-www hostname and page URLs without trailing
slashes. All internal page links, canonical tags, Open Graph URLs and XML
sitemap entries must follow the preferred URL format.

Register pages in `scripts/pages.json` without trailing slashes. The homepage
is the only exception and uses `/` as its registry key. Generated absolute
homepage canonical URLs use `https://fridargichuki.com`.

Public URLs and physical HTML file paths are separate.

| Public URL path | Registry key | Physical file |
| --- | --- | --- |
| `/` | `/` | `public/index.html` |
| `/privacy-policy` | `/privacy-policy` | `public/privacy-policy/index.html` |
| `/case-study` | `/case-study` | `public/case-study/index.html` |
| `/case-study/legaltech-saas-marketing` | `/case-study/legaltech-saas-marketing` | `public/case-study/legaltech-saas-marketing/index.html` |

Keep the existing directory structure with an `index.html` file for each page.
Do not rename physical HTML files simply to match public URL paths.

Production Wrangler configuration uses `drop-trailing-slash` for static HTML
handling. Maintain explicit permanent redirects in `public/_redirects` for
historical URLs and supported trailing-slash variants.

When changing or removing an existing URL:

- Add a permanent 301 redirect to the preferred destination.
- Preserve historical URL variants that visitors or external websites may use.
- Avoid redirect chains, loops and unnecessary intermediate destinations.
- Update internal links, canonical tags, Open Graph URLs and sitemap entries.
- Remove obsolete HTML files and registry entries when redirects replace them.
- Preserve historical GitHub Pages destinations in the legacy deployment workflow.
- Verify that the destination returns HTTP 200.

Use root-relative internal page and asset links where appropriate to avoid
incorrect relative URL resolution on pages without trailing slashes.

Do not introduce a new URL format without reviewing its effect on redirects,
metadata, navigation, sitemaps, automated tests and both deployment environments.

## Sitemap and date maintenance

Before creating, updating, publishing, removing or redirecting a page or
changing its indexability, read [SITEMAP-RULES.md](SITEMAP-RULES.md).
The task is complete only when the registry, HTML, XML and validation report
agree. Keep these changes together in the same review.

- For each indexable page in `scripts/pages.json`, record the verified
  `datePublished` (YYYY-MM-DD), `changefreq` and `priority` (strings).
  Add `dateModified` only for a documented meaningful update. Check the
  related directories separately. Preserve publication dates across moves.
  Never substitute the build date. Resolve missing evidence before release.
- Run `python3 scripts/heads.py` to regenerate the WebPage JSON-LD block
  (`id="page-schema"`) and production XML. Maintain additional page-specific
  schemas separately and keep their dates consistent. Regenerate shared
  components with `node scripts/components.mjs` when navigation changes.
- Run `python3 scripts/heads.py --check`, `node --test`, `node staging/build.mjs`
  and `node scripts/build.mjs`. Both builds reject stale metadata. Review
  the production XML locally. Both sitemaps remain excluded from staging.
  Verify final URLs, HTTP status, indexing and XML content type as described
  in the rules. Report changed entries, dates, evidence and any gaps.

### Historical date evidence

The initial backfill preserves editorial dates. It excludes the backfill
itself, shared styling, navigation controls and URL-only changes.

| Pages | First publication evidence | Latest substantive change after publication |
| --- | --- | --- |
| Home | 2026-12-14, GitHub Pages release 0fbab9a, successful run 49321759007 | 2026-12-31, consulting content and pricing, 7442ffc |
| Case study directory | Same GitHub Pages release | 2026-12-30, directory introduction, cd0c84d in fd1d8c2 |
| Both case studies | Same release under companyformations and blackboiler | 2026-12-29, revised studies, evidence and metadata, 53d1fcd through 4b1e35e |
| Privacy and terms | 2026-12-28, 385fae1 and existing policy dates | None identified |
| Advertising disclosure | 2026-12-29, 48f9b5c | None identified |
| HTML sitemap | 2026-12-30, 381bb38 | Resources added the same day |
| Resources directory and three audit examples | 2026-12-30, fd1d8c2 | None on a later day |

After GitHub Pages switched to redirects, dates use the production branch
release history. Separate Cloudflare deployment timestamps were unavailable.
The audit examples use the report default because their primary content is
the audit findings and recommendations.

## Static page metadata

Add a folder with an index.html under public and register its canonical path
without a trailing slash in scripts/pages.json. Provide a unique title and
description. Optional fields include canonical (another registered path),
robots, type, image (a root-relative WebP hero screenshot) and alt. Without
an image the canonical page or homepage provides the preview. Keep page
stylesheets, scripts and JSON-LD in the HTML.

Run `python3 scripts/heads.py` and commit the regenerated HTML and sitemap.
Verify with `python3 scripts/heads.py --check` and `node --test`.

The metadata generator converts physical HTML file paths into registry paths
and uses the preferred absolute URL format for canonical tags, Open Graph URLs
and XML sitemap entries.

Production serves static files. Cloudflare manages analytics separately.
Reserve the analytics section in the generator for any approved future tags.
The staging Worker overrides robots metadata, headers and robots.txt.
Wrangler runs `node staging/build.mjs` from the project root via the staging
configuration's build hook. The generated `staging/.wrangler/staging-public/`
omits both sitemaps, the sitemap stylesheet and all footer links to the sitemap.

## Static header

Keep one `<!-- GLOBAL HEADER START -->` and `<!-- GLOBAL HEADER END -->`
pair between the skip link and main content. Edit `scripts/header.html` and
`scripts/pages.json`, then run `python3 scripts/heads.py` and
`node scripts/components.mjs`. Commit the resulting source with the inputs.
Run both commands with `--check` and run `node --test` before pushing.
The staging build checks the generated HTML before copying assets.

Set `navLabel` and numeric `navOrder` for a top-level link. For a dropdown
directory, also set `navOverview` to the directory link text. Give its children
a matching `navGroup` equal to the directory label and their own labels and
orders. Empty groups are hidden. Omit navigation fields for footer-only pages.
Use `navHref` for a root-relative destination override and `navButton` for
the Contact style. Redirects, alternate canonicals, noindex pages and entries
with `published: false` are excluded from header generation and navigation.
Keep drafts outside public until release, as this only controls navigation.

Navigation links must use canonical paths without trailing slashes, except
for the homepage and root-relative fragment destinations such as `/#contact`.

## Global footer

Edit identity, copyright wording and professional details in
`scripts/footer.html`. Keep its template placeholders and style the shared
components in `public/assets/css/global-navigation.css`. Each published page
needs one pair of `<!-- GLOBAL FOOTER START -->` and `<!-- GLOBAL FOOTER END -->`
markers after the main content. Give the body `id="top"` for the footer logo's
back-to-top link. The component build uses 2027 or the current UTC year, whichever is later.

Use the same canonical entries without trailing slashes in `scripts/pages.json`
for both menus. Footer links always use the registered page path.

- Set `footerGroup` to `About`, `Expertise`, `Explore` or `Legal`. Change the
  order of sections in `footerGroups` in `scripts/components.mjs`. Groups with
  no eligible links disappear automatically.
- Set `footerLabel` to override `navLabel` or, if absent, the page title.
  Set numeric `footerOrder` to override `navOrder`. Lower numbers appear first.
- Only pages with an explicit `footerGroup` appear in the footer. Keep Explore
  limited to the Case Studies and Resources hubs. Adding a case study to a
  header dropdown leaves the footer unchanged.
- To publish an expertise or service page, add its real index.html and register
  its metadata with `"footerGroup": "Expertise"`, a short `footerLabel` and
  a numeric `footerOrder`. Add header fields only if needed. Remove
  `published: false` when ready. Keep unpublished content out of deployable
  assets. Navigation filtering does not restrict direct access to files.

Regenerate and validate both components from the repository root.

```sh
python3 scripts/heads.py
node scripts/components.mjs
python3 scripts/heads.py --check
node scripts/components.mjs --check
node --test
node staging/build.mjs
```

Commit the templates, registry and regenerated source together. The production
source includes the HTML sitemap, XML sitemap and footer sitemap link.

The staging build creates a separate copy of the production source, removes
the sitemap list item and checks for remaining sitemap references before
deployment. It must not modify or remove sitemap resources from `public/`.

## Shared enquiry form

Edit `scripts/enquiry.html` and regenerate with `node scripts/components.mjs`.
Include a single `<!-- GLOBAL ENQUIRY START -->` and `<!-- GLOBAL ENQUIRY END -->`
pair before the closing body tag on new pages. On the homepage the pair belongs
inside the consultation layout so the same form can also display inline.

The homepage registry entry owns the Contact `navAction`. Use `href="/#contact"`
to open the dialog on any page. Plain `#contact` links retain their local anchor
behaviour, including the homepage pricing selections. The former Contact URLs
redirect to the homepage section. Without JavaScript the section offers email.

`public/assets/js/enquiry.js` starts Turnstile on the homepage and on first
opening elsewhere. Keep the service options aligned with the Worker. Calendar
opens only after the Worker confirms a verified enquiry and email delivery.

## CSS and font delivery

Run `npm ci` before building or running tests. Use `node scripts/build.mjs`
to preview production in `.wrangler/production-public` and
`node staging/build.mjs` to preview staging in `staging/.wrangler/staging-public`.
Edit the original CSS in `public/assets/css`. Use root-relative asset URLs.

The shared build uses PostCSS to keep the header, page opening and responsive
layout inline. It moves selected lower sections, the enquiry form and print
rules into content-hashed stylesheets. The case study index and sitemap keep their
footers inline for taller screens. These sheets load with print media until
ready, with ordinary stylesheet links for visitors without JavaScript.
Production appends one public, immutable cache rule to the built `_headers`
for each generated CSS URL. Staging keeps versioned files private and
retains its indexing restrictions.

When adding components, check the deferred selector groups in
`scripts/styles.mjs`. Keep overlapping rules together in source order,
including container queries. Add classes created only by JavaScript to
`dynamic` before using them as leading selectors on the optimised templates.
Compare cold and repeat loads, test narrow and wide layouts with CSS requests
delayed, and check the menu, dialog, print and no-script views.

The head generator shares one Montserrat v9 Latin variable font across pages.
The original upright source is Google Fonts' ofl/montserrat/Montserrat[wght].ttf
under the included OFL. To regenerate with fontTools and Brotli, run

```sh
fonttools varLib.instancer 'Montserrat[wght].ttf' wght=400:700 -o range.ttf
fonttools subset range.ttf --unicodes='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2264-2265,U+FEFF,U+FFFD' --flavor=woff2 --output-file=montserrat.woff2
```

For a new subset, use the first 12 SHA-256 hex digits in the filename,
update `public/_headers` and `scripts/heads.py`, and regenerate heads.
Check coverage before adding content in other scripts.

## SVG icons and diagrams

Keep all SVG definitions in the minified `public/assets/icons.svg` sprite.
Search its symbol IDs first and reuse existing artwork. Add any new symbol
with a descriptive, unique lowercase hyphenated ID and a viewBox before
referencing it. Duplicate symbols, inline graphics, scripted SVG shapes,
separate SVG files and SVG data URIs are prohibited.

Use this pattern in static pages and shared templates.

```html
<svg aria-hidden="true" width="18" height="18"><use href="/assets/icons.svg#arrow"></use></svg>
```

Preserve the wrapper's sizing, responsive rules and accessible name. Keep
title and description elements for labelled diagrams in the page. Style
the wrapper or use element and inherit currentColor for themeable icons.
For shared components regenerate pages with `node scripts/components.mjs`.

Run `python3 scripts/icons.py` and `node --test`. Both Wrangler builds run
the Python 3 standard-library check before copying assets. Test at desktop,
tablet and mobile widths with JavaScript enabled and disabled.

Keep the Montserrat hint in Resource Hints. Let the first use load the
sprite. Do not preload it or add same-origin preconnect or DNS prefetch.
A local Chrome comparison found no consistent preload gain across pages.
Recheck cold and warm transfers before changing this policy.

Both builds substitute `/assets/icons-<12 SHA-256 hex digits>.svg` in HTML.
The original path remains available for older pages. Only the hashed sprite
gets one year of immutable caching, public in production and private on
staging. Allow Cloudflare to negotiate SVG compression. Verify the response
headers and a single transfer on cold navigation after deployment.

## Cookie consent

The build puts denied Google Basic Consent Mode v2 defaults in the head
and the in-flow consent banner first in the body, including on the 404 page.
Only https://fridargichuki.com can load Clarity, after analytics opt-in.
Analytics is the only optional purpose. No GA4, GTM, Ads or UET tag is
installed. All advertising signals stay denied. Reassess and increment
`policyVersion` before adding purposes. Keep enquiry values masked.

Both decisions expire after 180 days. The site checks on load, on a timer,
on return to a tab and across tabs. Local storage has no native expiry.
The site removes stale entries when it next runs. Cloudflare Web Analytics
is edge-managed and Turnstile protects enquiries.

Withdrawal restricts the outgoing document’s connection and image targets
before sending denied Consent V2 and stopping the SDK. Clarity may try to
flush buffered events and restart cookieless tracking. Reload discards the
SDK and temporary CSP. Already-sent traffic cannot be recalled. Clean only
known visible cookies on the current host and Clarity’s session key.
Confirm the Clarity project requires consent and verify provider settings
before release.

Test both builds with clean browser storage. Check Network, cookies,
`sessionStorage._cltk`, `localStorage['site-consent']` and `dataLayer`.
Test both choices, expired records, withdrawal across tabs and re-opt-in.
Staging must never contact Clarity. For offline production tests serve local
files under the production origin with all outbound requests intercepted.
Check the SDK’s final beacon is blocked by CSP before it reaches the network.
