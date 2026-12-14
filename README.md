# ReidTravel

A private travel helper for your phone, built for travelling with a toddler.

- **Trip**: your travel spreadsheet, grouped by day. Once the trip starts it opens at today: earlier days fold away (a button brings them back), a hotel or rental you are still in shows under today, and things from more than an hour ago today are dimmed. Booked times show in the plan without any switch: train and flight departures and arrivals (with bag drop and gate), check-in and check-out, ticket times and leave-by reminders, in the phone's clock format. A vague slot like "Afternoon" gives way to the booked time. The **More booking details** switch on the main plan tab adds seats, bag allowances, confirmation numbers and notes under each item. Copy confirmation numbers and open links. Each stop and each night's hotel says whether anything on your to-do list is within a 15-minute walk (at toddler pace); tap it for the list with walking directions.
- **To do**: one list of places to go, not by day. A tab named like "To do" (or "Ideas", "Wish list") in your spreadsheet and the places you save in Nearby are the same list, shown where that tab was. The list is nearest first, measured from where you are (or the spot picked in Nearby, or tonight's hotel), with the places within a 30-minute toddler walk as a group at the top, then farther ones, then other cities. Each place has directions, Cabify, its Google Maps page and Remove; **Map** shows them all as numbered pins, opening on the close ones (in yellow) around you. Nearby starts with the list's places within a 30-minute walk of where you are, and a search puts places already on the list first, tagged and with yellow pins. Rows from the sheet are looked up on Google Maps once, so they get pins and walk times. A place you remove stays removed; a row deleted from the sheet leaves the list at the next import or sync.
- **Nearby**: one tap for playgrounds (indoor and outdoor; indoor ones are tagged and come first when rain is likely), museums, zoos and aquariums, libraries, coffee and treats (specialty coffee, churros, gelato, tiramisu), Christmas (markets, nativity scenes, ice rinks), vinyl and vintage (record stores, vintage clothes), and pharmacies and groceries (organic shops tagged and ranked higher). Pick how far: a 10 minute walk, a 10 minute drive, 20 minutes on transit, or anywhere. Each place shows a rough time for that choice, open/closing-soon, and Google's kid-friendly, restroom and step-free flags. **Cabify** opens the Cabify app heading to that place and copies the address too, in case Cabify doesn't fill in the destination (Cabify doesn't document a link for this, so the app uses the one other apps use). When rain is coming it highlights indoor options. Search from where you are, a stop on today's plan, or any address.
- **Tickets**: boarding passes, train and museum tickets and booking PDFs, kept on the phone and readable with no signal. Each PDF is turned into page pictures when you add it, so QR codes open instantly at the gate. The app guesses each ticket's day from the text, and the Trip view shows a Tickets button on those days. The screen stays on while a ticket is open.
- **Backup**: Setup → Back up this phone makes one file with the trip, the to-do list, settings and tickets, to save in Files or iCloud Drive or AirDrop to another phone, where Restore loads it. The passcode, booking details and chats are left out; the details come back once the passcode is in. The app also asks the phone to keep its storage instead of clearing it when space runs low.
- **Ask**: a personal travel agent (OpenAI). It knows your plan, where you are and the weather, searches Google Maps for real places, and searches the web for events ("toddler events this weekend near the hotel"). It also knows the family's interests for this trip (the `INTERESTS` list in `app.js`): it ranks picks by them, helps with Spanish phrases and translation, and checks that metro and train stations have elevators before suggesting them for the stroller.

Made for a phone first. On a tablet the column widens and results run two across; on a laptop or iPad in landscape the tabs move to a rail on the left and Map shows the map beside the list.

## Privacy

There is no server. The app is a few static files; everything you enter (trip, keys, saved places, chats) stays in the app's storage on your phone. The one thing built in is the Google Maps key (see step 3). The only outside calls:

| Service | What it gets | When |
|---|---|---|
| Google Maps / Places | Your search terms and the spot you're searching around; the name of a plan stop, once, to find it on the map | Every Nearby search; today's and tomorrow's stops, and any stop whose saved-places button you tap |
| Google Sheets | Read-only access to your sheet, with your own sign-in | Only if you use Live sync |
| Open-Meteo | Coordinates, for the weather | When the location changes |
| OpenAI, through your relay on Cloudflare | Your question, location, weather, crew notes and the trip spreadsheet | Only when you use Ask |
| jsDelivr | A request for the PDF reader (PDF.js); your file is read on the phone and never uploaded | The first time you add a PDF ticket |

Tickets are never sent anywhere, including to the travel agent. Columns that look like passports, cards, passwords or account numbers are never sent to OpenAI. Confirmation numbers and money columns (costs, estimates, budgets) aren't either, unless you turn that on in Setup. Setup → Privacy → "Erase everything" wipes the phone copy.

## Set it up (about 20 minutes)

### 1. Host the files

Put this folder on any static HTTPS host. The code holds no keys and no trip data, so a public host is fine. Some options:

- **GitHub Pages** on a personal account: push the folder to a repo, then Settings → Pages → Source: **GitHub Actions**. The included workflow (`.github/workflows/pages.yml`) publishes every push to `main`.
- **Netlify Drop**: drag the folder onto app.netlify.com/drop.
- **Cloudflare Pages**: upload the folder as a new project.

HTTPS is required: phones only share your location with secure pages.

### 2. Install it on your phone first

Open the site on your phone, then **Share → Add to Home Screen** (iPhone, Safari) or **⋮ → Install app** (Android, Chrome). Open it from the home-screen icon and do the rest of the setup **inside the installed app**. On iPhone the installed app keeps its own storage, separate from Safari.

### 3. Google Maps key

1. Go to console.cloud.google.com and create a project. Billing must be on; Google's monthly free usage should cover a family trip.
2. APIs & Services → Library: enable **Maps JavaScript API** and **Places API (New)**.
3. Credentials → Create credentials → **API key**.
4. Restrict the key. Application restrictions → Websites → `https://YOUR-SITE/*`. API restrictions → the two APIs above.
5. Billing → Budgets & alerts: set something like a $10 alert.
6. Build it in: save the key as a repository secret named `GMAPS_KEY` (Settings → Secrets and variables → Actions), then run the Deploy workflow. The workflow writes it into the published `app.js`; the repo itself never holds it. To change the key later, update the secret and run Deploy again.

   Or, on another host without the workflow: paste the key into Setup → Google Maps on the phone. A key typed there always wins over the built-in one.

A built-in key can be read by anyone who opens the site, as with any website that shows a Google map. Step 4's website restriction is what keeps it safe: Google refuses it from anywhere else. For a hard cap on cost, also set a daily quota under APIs & Services → Places API (New) → Quotas.

### 4. Bring in your spreadsheet

Any layout works. The app looks for columns like Date, Time, Name/Activity, Type, Location/Address/Hotel, City, Notes, Confirmation, Link and Cost. It skips title rows, fills blank dates from the row above in an itinerary (not in a list of ideas), treats Google Maps links as a Map button, and reads ranges like `Dec 9–14` or Check-in/Check-out columns as stays. A calendar-style tab (days across the top, Morning/Lunch/Afternoon down the side, city and hotel in merged cells above the days) is read as a day-by-day plan. You can fix any column match under Setup → "Check how columns were read". To drop a tab you don't need in the app (a budget, say), tap its ✕ under Setup → Your trip spreadsheet; it stays out when you import or sync the sheet again.

- **Paste**: in the Google Sheets app, select the cells, copy, paste into Setup.
- **File**: in Google Sheets, File → Download → **Microsoft Excel (.xlsx)** brings in every tab. CSV works for a single tab.
- **Live sync** (optional, can re-sync on the road): in the same Google Cloud project, enable the **Google Sheets API**. Set up the OAuth consent screen (External, Testing, add yourself as a test user). Then Credentials → OAuth client ID → Web application, with `https://YOUR-SITE` as an authorized JavaScript origin. Paste the client ID and your sheet's link into Setup → Live sync and tap **Sync now**. Access is read-only and the token stays in memory.

### 5. Turn on the travel agent (optional)

Ask uses gpt-6-luna, OpenAI's cheapest current model, with Google Maps, weather and web search. OpenAI refuses requests from a web page that carry a key, so the key lives in a small Cloudflare Worker (`worker/`), and the phone holds only a passcode for it.

1. Create an API key at platform.openai.com (API keys). Buy prepaid credit under Billing and leave auto-recharge off, so it can never spend more than that.
2. From `worker/`, deploy the relay once: `npx wrangler login`, then `npx wrangler deploy`, then `npx wrangler secret put OPENAI_API_KEY` and `npx wrangler secret put PASSCODE` (any long random passcode). To replace the key later, run the `OPENAI_API_KEY` line again.
3. Type the passcode into Setup → Travel agent. Setup says straight away whether it works.

The relay also keeps the trip's booking details (check-in times, seats, notes) in its KV store and gives them to the app with the same passcode, so they never go in this public repo. The phone keeps a copy for offline use. To change them, edit a JSON file shaped like `{ "items": [{ "date": "2026-12-17", "match": "words from the plan item's name", "kind": "Stay", "title": "…", "facts": [["Check-in", "3 PM"]], "notes": "…", "where": "address", "conf": "…" }] }` and run `npx wrangler kv key put details --path that-file.json --binding TRIP --remote` from `worker/`. Items whose `match` isn't found in that day's plan show as their own entries. An item with a `"time"` sets that plan row's time, and its `Departs`, `Arrives`, `Bag drop` and `Gate` facts show under it all the time. An item with `"kind": "To do"` and a `"time"` is its own timed row, for reminders like when to leave for the station.

The same file can also hold the hotels and places picked before the trip:

- `"stays": [{ "name": "…", "city": "…", "from": "2026-01-10", "to": "2026-01-14", "checkIn": "From 3 PM", "checkOut": "By 11 AM", "where": "address", "lat": 12.34, "lng": 56.78, "note": "…" }]`. `lat` and `lng` are optional: without them the app looks the hotel up once. Each night's hotel shows as **Home base** under that day in My plan, and check-in and check-out are rows of the plan at their times. A plan row that already is the stay, or says it's the check-in, gets the time instead of a second row. It's also the first stop in Nearby, and Ask plans from it when it doesn't know where you are. `to` is the check-out date.
- `"saved": { "rev": 1, "places": [{ "id": "pick-…", "name": "…", "type": "…", "addr": "…", "lat": 12.34, "lng": 56.78, "url": "Maps link", "web": "website", "note": "…", "when": "…", "alias": "the name your to-do tab uses, if different" }] }`. A new `rev` adds these to the to-do list and updates the ones already there; a place removed on the phone stays removed. A to-do row with the same name (or `alias`) becomes this place rather than a second entry.

The relay accepts only gpt-6-luna and the app's own tools, caps answer length, tells OpenAI not to store anything (`store: false`), and keeps no logs. Browsers may call it only from `https://caseofbase.github.io` (and localhost, for testing); the passcode is what keeps everyone else out. If you fork this, change `AI_URL` in `openai.js` and `SITE` in `worker/index.js`.

Web searches cost about a cent each and are most of the bill; a typical question costs 1 to 3 cents. "Quick" answers in Setup make it faster.

## Good to know

- Google Maps doesn't list events. For those, use Ask, which can search the web.
- Keys typed in Setup sit in the phone's app storage. Anyone who can unlock your phone and open the app could read them, so keep the spend limit and budget alert on.
- Trip view, saved places and tickets work offline. Searching, Ask and adding a PDF ticket need a connection.
- Add tickets inside the installed app (not in Safari), since on iPhone the two keep separate storage. Keep the originals in your email or Files too, and make a backup in Setup: if the phone runs very low on space, the system can clear a web app's storage, and removing the Home Screen icon deletes it.

## Releasing and rolling back

Every push to `main` publishes the site. The Deploy workflow first checks that `app.js`, `openai.js`, `sw.js` and the manifest parse, and publishes nothing if one doesn't. Bump the version in `sw.js` (`reidtravel-vNN`) with every release so phones pick it up; they get it on the next launch after it's published.

Each release that has been checked on the live site gets a tag (`v31`, …). To go back to the last good one, revert everything after its tag and push:

```bash
git revert --no-edit v31..HEAD
git push origin main
```

## Files

`index.html` (layout and styles), `app.js` (everything else), `sw.js` (offline cache), `manifest.webmanifest` and icons (home-screen install).
