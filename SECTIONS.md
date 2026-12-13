# Super Car Rent a Car | Section register

## Art direction

The editorial sequence follows the key across a single desk in Ajman. Photographs of palms, paved streets, luggage and the handover give the practical questions a setting. The car and the office share the opening spread. The rental sequence puts the person making the enquiry first.

[BRAND.md](BRAND.md) describes the palette, type and spacing. [site.css](site.css) holds the shared design tokens. The photographic contrast test samples each title, line, story link, wordmark, emblem and menu control. The brightness test compares the band between the two fades with the same image and framing after both fades are disabled.

## Business details

The site covers one rental office in Al Jurf 2, Ajman. Contact carries the full street address. Our cars is the only car selection page. Specific arrangements and opening times are questions for the desk.

The [WhatsApp link](https://wa.me/971551500555) and [phone link](tel:+971551500555) use the same number. Asad should confirm both before sharing. Each page supplies its own question. The [map search](https://www.google.com/maps/search/?api=1&query=Super%20Car%20Rent%20a%20Car%20Al%20Jurf%202%20Ajman) uses the name and area. [Instagram](https://www.instagram.com/supercarrentacar/) appears on Contact and in the footer.

## Shared elements

- The SC mark and the menu sit over the opening photograph. The menu links to all nine pages in reading order.
- The floating WhatsApp link becomes available once the entire cover scrolls out of view. Its question matches the closing button.
- Each closing section contains the invitation, phone number, photograph, directions and reviews link. The Google rating is plain text here alone.
- The [Big Wordmark footer](https://21st.dev/@vilqor/components/wordmark-footer) uses three groups of links, a phone row and the full name. The same groups expand on phones.
- The name سوبر كار لتأجير السيارات appears in the Contact introduction and each footer. Keep the right-to-left span intact. The browser test checks that the local Mada subset joins the letters.
- The [error page](404.html) replaces the photograph with a short directory and keeps the shared menu, closing and footer.

## Page order

The following lists run from the cover to the closing invitation.

### [Home](index.html)

1. Home cover
2. The handover in Al Jurf
3. Our cars and the office
4. First message and rental process
5. A note on shaded parking
6. Style inspiration
7. When would you like to drive?

### [Our cars](our-cars.html)

1. Our cars cover
2. What goes in the car?
3. What’s included
4. Choosing at the office
5. From the driving seat
6. Who it’s for
7. Questions about the car
8. Ask about your choice of car
9. Tell us what needs to fit

### [Our Al Jurf office](al-jurf-office.html)

1. Our Al Jurf office cover
2. Across the desk in Al Jurf
3. What’s included
4. A visit to Al Jurf
5. Finding the office
6. Who it’s for
7. Questions for the Al Jurf desk
8. Arrange an office visit
9. Let’s plan your visit

### [How to rent](how-to-rent.html)

1. How to rent cover
2. Renting in eight steps
3. Planning your drive
4. Share your plans with us

### [Renter's guide](renters-guide.html)

1. Renter's guide cover
2. Packing in the heat
3. Getting ready and finding shade
4. Preparing for your visit
5. Planning a drive in Ajman?

### [Style inspiration](style-inspiration.html)

1. Style inspiration cover
2. A drive in soft light
3. Reflections and roads
4. Where are you headed?

### [About](about.html)

1. About cover
2. One office in Al Jurf
3. The questions we ask
4. Meeting in Al Jurf
5. Speak with the Al Jurf desk

### [FAQ & booking](faq.html)

1. FAQ & booking cover
2. Booking in Al Jurf
3. At the rental desk
4. Still have a question?

### [Contact](contact.html)

1. Contact cover
2. Writing and calling the office
3. Directions to Shop 2
4. Send your dates to Al Jurf

## Image map

Home switches to its wide photograph at a viewport aspect ratio of 6:5. On taller screens, the selected cover also supplies the strip of road or sky that keeps the cars and buildings in proportion. Our cars, Our Al Jurf office, Style inspiration and Contact use this framing on narrow screens. Contact opens with the evening street and closes with the forecourt. The gallery moves the chosen picture into its viewer.

The [sharing preview](images/whatsapp-preview.jpg) uses the wide Home image. The pictures illustrate a rental conversation. Check the details of the cars and premises with the office.

| Page | Hero | Body images in reading order | Closing |
|---|---|---|---|
| [Home](index.html) | hero-mobile / hero-wide | step-keys, cars-line, office-front, step-message, guide-parking, detail-2, gallery-2 | closing |
| [Our cars](our-cars.html) | cars-line | car-interior, car-boot, car-wheel, keys-tray, car-dash | closing |
| [Our Al Jurf office](al-jurf-office.html) | office-front | step-welcome, office-lounge, office-desk | closing |
| [How to rent](how-to-rent.html) | keys-tray | step-message, step-welcome, step-choose, step-documents, step-inspect, step-keys, step-drive, step-return | closing |
| [Renter's guide](renters-guide.html) | guide-kit | guide-check, guide-parking | closing |
| [Style inspiration](style-inspiration.html) | gallery-1 | car-coast, detail-2, detail-1, car-road, gallery-2 | closing |
| [About](about.html) | car-interior | about-office, about-detail | closing |
| [FAQ & booking](faq.html) | car-road | Text and contact links | closing |
| [Contact](contact.html) | closing | Text and contact links | forecourt |

## Slot inventory

| Image | Ratio | Largest WebP | Description |
|---|---|---|---|
| hero-mobile | 9∶16 | 720 × 1280 | A slate car under tall palms beside a sunlit wall in Ajman. |
| hero-wide | 16∶9 | 1280 × 720 | Afternoon light falling across a slate car and a row of palm trees on a quiet street. |
| forecourt | 4:5 | 569 × 711 | Parked cars in front of shaded glass windows. |
| cars-line | 4:5 | 908 × 1135 | A line of light and dark cars on paving striped with palm shadows. |
| car-interior | 4:5 | 908 × 1135 | Stitched brown seats and a dark dashboard facing a sunlit street. |
| car-dash | 4:5 | 908 × 1135 | Close view of a steering wheel with a stitched rim and a plain instrument panel. |
| car-boot | 4:5 | 908 × 1135 | Two upright cases and a folded blanket inside an open boot. |
| car-wheel | 4:5 | 908 × 1135 | Silver spokes under a curved slate wheel arch. |
| car-road | 4:5 | 908 × 1135 | A grey car in profile on a quiet road alongside the beach. |
| car-coast | 4:5 | 908 × 1135 | A white car parked by a low wall with palms and open water beyond. |
| office-front | 4:5 | 908 × 1135 | A potted plant and glass shopfront beside a parked car under a pale facade. |
| office-desk | 4:5 | 545 × 681 | Pen, closed folder and keys on a wooden desk by a window. |
| office-lounge | 4:5 | 713 × 891 | Two brown chairs and a small table against a slate wall. |
| keys-tray | 4:5 | 908 × 1135 | A silver and black key fob in a stitched leather tray on a desk. |
| step-message | 4:5 | 908 × 1135 | Hands holding a phone beside coffee with a car parked in the shade beyond. |
| step-welcome | 4:5 | 816 × 1020 | A man in a dark polo greeting a visitor in white at a glass door. |
| step-choose | 4:5 | 908 × 1135 | Two men beside a line of parked cars, one gesturing towards the row. |
| step-documents | 4:5 | 758 × 948 | A dark booklet and plain card being passed across a desk. |
| step-inspect | 4:5 | 908 × 1135 | Two men examining the front of a white car near its headlight. |
| step-keys | 4:5 | 908 × 1135 | A key held by its ring above an open hand across a wooden desk. |
| step-drive | 4:5 | 908 × 1135 | A view past a driver’s hands on the wheel towards a palm-lined street. |
| step-return | 4:5 | 908 × 1135 | A man approaching a visitor at the open door of a parked car. |
| guide-kit | 4:5 | 908 × 1135 | Sunglasses, a water bottle, a phone holder, a folded map and a cloth on a leather seat. |
| guide-parking | 4:5 | 908 × 1135 | A silver car beneath a broad parking canopy with palms in the distance. |
| guide-check | 4:5 | 908 × 1135 | Hands holding a round pressure gauge and an air hose beside a wheel. |
| about-office | 4:5 | 656 × 820 | A small wooden desk and brown chairs seen through a glass office front. |
| about-detail | 4:5 | 908 × 1135 | Two seams following the edge of a leather seat beside a silver door handle. |
| detail-1 | 1:1 | 1024 × 1024 | A key fob on folded slate fabric beside tortoiseshell sunglasses. |
| detail-2 | 1:1 | 1024 × 1024 | A palm reflected in beads of water across a car bonnet. |
| gallery-1 | 4:5 | 908 × 1135 | A dark car at a palm-shaded corner beside a sunlit sand-coloured wall. |
| gallery-2 | 4:5 | 908 × 1135 | A silver car against dunes in the low evening sun. |
| closing | 4:5 | 908 × 1135 | Two cars parked beside warmly lit windows beneath a pale evening sky. |
