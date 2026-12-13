# Super Car Rent a Car

Super Car Rent a Car is an independent car rental office in Al Jurf 2, Ajman. Visitors can plan a visit, read about collecting and returning a car, and send their dates to the desk on WhatsApp.

## Pages

| Page | File |
| --- | --- |
| Home | [index.html](index.html) |
| Our cars | [our-cars.html](our-cars.html) |
| Our Al Jurf office | [al-jurf-office.html](al-jurf-office.html) |
| How to rent | [how-to-rent.html](how-to-rent.html) |
| Renter’s guide | [renters-guide.html](renters-guide.html) |
| Style inspiration | [style-inspiration.html](style-inspiration.html) |
| About | [about.html](about.html) |
| FAQ & booking | [faq.html](faq.html) |
| Contact | [contact.html](contact.html) |

## Before sharing

- **Asad should confirm that 055 150 0555 receives calls and WhatsApp messages.** The number on the owner’s link page matches Google Maps. Check the prefilled question from each page on a phone.
- Ask the owner to verify the address on Contact, the [map search](https://www.google.com/maps/search/?api=1&query=Super%20Car%20Rent%20a%20Car%20Al%20Jurf%202%20Ajman) and the [Instagram profile](https://www.instagram.com/supercarrentacar/).
- Confirm the rental process, Arabic name and closing rating with the owner. Check that the illustrative photographs are suitable for sharing. The office confirms opening times directly.
- Check the [sharing preview](images/whatsapp-preview.jpg) and repeat the mobile tests after deployment.

## Deploy on Vercel

Import the GitHub repository with the repository root as the project directory. Select **Other** for the framework. Leave the install and build commands empty and use `.` as the output directory. [vercel.json](vercel.json) sets the static hosting, cache and security headers. [.vercelignore](.vercelignore) excludes documentation, scripts, QA and local reports.

The configured origin is `https://super-car-rent-a-car-ajman.vercel.app`. Home uses `/`. The eight other pages retain their `.html` paths. The [error page](404.html) uses root-relative assets and links at any depth. It carries `noindex` and stays out of the [sitemap](sitemap.xml).

### Change the site origin

Run the following command from the repository root with the new HTTP or HTTPS origin. Omit paths, credentials, queries and fragments.

```sh
node scripts/set-site-url.mjs https://example.com
```

The script reads the current origin from the canonical link in Home. It updates all HTML pages, including the 404 and any pages in subfolders, plus [robots.txt](robots.txt), [sitemap.xml](sitemap.xml) and this README. Repeating the command with the same origin leaves the files untouched. Redeploy to publish the change.

## Mobile loading

- The browser preloads the selected WebP cover at high priority. Home uses its wide photograph at viewport aspect ratios of 6:5 and above.
- Each image has dimensions, alt text and explicit responsive sizes. Below the cover, images load lazily and decode asynchronously. Smaller WebPs suit narrow screens at lower pixel densities.
- [site.css](site.css) contains the palette, type and layout. The three local WOFF2 subsets preload and use `font-display: swap`. [site.js](site.js) runs after the browser parses the page.
- Use new filenames for replacement images, fonts and icons because the browser can retain them in its cache. HTML, CSS and JavaScript revalidate on each visit.

## Local verification

Run these commands from the repository root with Node.js, Chrome, Hallmark and Python 3 available. The local `qa/node_modules` symlink supplies `playwright-core`, `puppeteer-core`, `lighthouse` and `chrome-launcher`. For a fresh clone, install those packages under `qa/` or link an existing installation. [qa/server.mjs](qa/server.mjs) defines the Chrome executable path.

```sh
node qa/sloplint.mjs
node qa/check.mjs
node qa/hero-contrast.mjs
node qa/hero-brightness.mjs
python3 qa/contrast.py
node qa/shots.mjs
node qa/lh.mjs
```

The browser checks start and stop their own local servers. Layout checks cover the nine pages and the 404 at 360, 390 and 430 pixels. They also check desktop navigation, the footer, Arabic joining, copy, links and metadata. The contrast and brightness tests cover seven widths from 360 to 1920 pixels. Opening screenshots at 390 × 844 go to `qa/reports/shots/`.

Lighthouse tests one page at a time. It writes local reports to `lighthouse/` and the table to `lighthouse-summary.md`. After deployment, run `node qa/lh.mjs --live` to test the configured origin and save separate reports in `lighthouse/live/`.
