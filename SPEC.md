# Our Journeys: private family travel archive

Build a private website where our family collects, organises and revisits photos from our holidays. It replaces scattered phone albums and should still work, and still be ours, in 20 years. New trips are created from a phone, in the site itself, with no code changes.

**Start here:** save this whole prompt as `SPEC.md` in the repository so later sessions can follow it. Then do phase 1 only, beginning with the questions marked OPEN.

Two things matter most, in this order:

1. **No photo is ever lost.** The originals are irreplaceable.
2. **Uploading from an iPhone is effortless.** A family member on holiday creates an album, picks 80 photos and puts the phone away, without instructions.

If a feature conflicts with either, the feature gives way.

## 1. Decisions

Use these defaults. Before writing code, ask me about every line marked OPEN, in one message, with your recommendation.

- **Name:** "Our Journeys", configurable along with the subtitle and branding.
- **Users:** about 10 family members, plus occasional guests.
- **Language:** Swedish by default, English via a discreet switch.
- **Hosting:** Cloudflare: Workers, R2 for photos, D1 for data. OPEN: the alternative is Supabase for login and data, Netlify for the site, R2 for photos.
- **Frontend:** React, TypeScript, Vite, Tailwind. Few dependencies.
- **Login:** OPEN: emailed sign-in link, passkeys, or both.
- **Video and Live Photos:** OPEN: photos only at launch, but the data model must allow video later.
- **Independent backup:** OPEN: a second storage provider, or a scheduled copy to a computer or disk at home.
- **Budget:** free tiers during development. OPEN: monthly ceiling in production.

## 2. How to work

- Inspect the repository first and reuse what is there.
- Work through the phases in section 9. At the end of each, give me a working preview, a short summary and what to test on my phone. **Wait for my approval before the next phase.**
- Make small technical choices yourself and log them in `DECISIONS.md` with a one-line reason. Ask me about anything that affects cost, privacy, data loss or how the site feels to use.
- Explain design choices in plain language. I am not a designer.
- Do not create paid resources, upgrade plans or enable anything that can generate charges without my explicit approval.
- Development must be possible entirely in Claude Code's cloud environment with preview deployments. Do not rely on tools that must run on my own computer.
- Never report something as working unless you have run it. List what you could not test, such as behaviour on a real iPhone.
- Keep secrets out of the repository, and photos too.

## 3. Uploading

**Flow:** Upload → choose an album or create one (only destination and dates required) → pick photos → done. Captions, tags and sorting come afterwards and are always optional.

**Must do**

- Pick many photos from the phone library, take a new one with the camera, or drag and drop on desktop.
- Accept JPEG, PNG, WebP, HEIC/HEIF, and AVIF where supported.
- Show progress per photo. Retry only the ones that failed.
- Survive a lost connection: remember what was already uploaded and resume the rest. If the phone requires photos to be picked again, recognise the finished ones and skip them.
- Let people browse the site while an upload runs.
- Detect duplicates by a hash of the original file. Skip exact matches and say so. For likely matches, ask rather than delete.
- Confirm success only when the original is stored and its size or checksum has been verified.

**Known constraints: design around these and verify current details**

- iPhone Safari does not reliably continue uploads when the site is in the background or the phone is locked. Say so plainly in the interface ("Keep this page open") and make resuming easy.
- iPhone may convert HEIC to JPEG or leave out location when photos are picked in a browser. Test how the file input settings affect this. Keep the file exactly as received, and never assume that date or location exists.
- Cloudflare Workers have 128 MB of memory and, on the free plan, 10 ms CPU time per request. Do not decode or resize photos there. Send files directly to storage through short-lived signed upload URLs, and create display sizes in the uploader's browser, with a fallback for browsers that cannot decode HEIC.
- If making a display size fails, still save the original and queue the photo for another attempt.

## 4. Storage, privacy and backup

**Files**

- Keep three versions: the untouched original, a display version and a thumbnail. Never overwrite or recompress an original.
- Store metadata separately: date and time taken, location, device, orientation, original filename, uploader and hash.
- Display versions must have correct orientation and must not contain embedded location data.

**Access**

- Private by default, invitation only. Block search engines.
- Check permission on the server for every photo request, thumbnails included. A copied image address must not work for someone without access. Caching must not bypass this.
- **Administrator:** everything, including members, sharing, settings and storage.
- **Family member:** view permitted albums, upload, create albums, edit and delete their own photos, add captions, diary entries and favourites.
- **Guest:** view only the albums shared with them. Upload only if explicitly allowed.
- Administrators can create share links for single albums. Links expire, can be revoked, and do not expose photo locations or original files unless the administrator allows it.

**Backup and portability**

- Deleted photos go to a recoverable bin for 30 days (configurable).
- Keep an automatic copy of originals and database with a separate provider or at home. The bin does not count as a backup.
- Export a single album or the whole archive: original files in readable folders, plus captions, dates, diary and tags as JSON.
- Document how to restore everything and how to move to another host. Run a restore once and show me the result.

## 5. Pages

**Home**

- One large photo from a trip, the title and the line: "Places we've been. Moments we've shared. Memories we'll keep." (with a natural Swedish version). Optional slow rotation between chosen photos.
- All trips as large covers with destination, country, dates, photo count and optional short description. Sort by date, destination or country. Group by year once there are more than about 12 trips.
- World map of visited places that updates when an album is created. Selecting a place opens its album, or a list if we have been there more than once. No paid map service.
- A selection of favourite photos chosen by the family.
- A quiet line of real figures: countries, trips, photos, years.
- "On this day": photos from the same time in earlier years, shown only when there are any.

**Album** (for example `/journeys/thailand-2026`)

- Full-width cover, destination, dates, introduction, gallery, favourites, a small map and an optional diary.
- Gallery views: editorial layout (default), timeline by day, simple grid, slideshow.
- Filter by day, place, activity, photographer or custom collection, such as Beaches or Hidden gems.
- Order photos by date taken automatically. Suggest groups by day and place. Let people correct dates, since cameras are sometimes set to the wrong time zone.
- Diary: daily entries, restaurants, places, funny moments, tips for next time. Always optional and secondary to the photos.

**Photo viewer**

- Fullscreen. Swipe and pinch to zoom on phones, arrow keys on desktop.
- Shows caption, photographer, date and place when known. Buttons for favourite, download original and slideshow.
- Loads high resolution only when needed and preloads the next photo.

**Managing photos:** edit captions and dates, move between albums, tag, set cover, delete with confirmation.

**Administration**, kept separate from the main site: albums and their order, covers, members, share links, homepage content, branding, failed uploads, deleted photos, exports and storage.

**Phone navigation:** Home, Journeys, Upload, Favourites, Profile. Upload is the most prominent.

## 6. Design

It should feel like opening a well-made photo book: warm, calm and personal.

- Photos lead. Interface elements stay quiet and never compete with them.
- Scandinavian restraint with a travel magazine's sense of layout: generous space, large images and deliberate variation in size and placement.
- Ivory, sand, charcoal and muted natural tones. A distinctive serif or similarly characterful typeface for titles, with full support for å, ä and ö.
- Motion is subtle and respects the reduced-motion setting.
- Avoid what makes sites look generic: rows of identical rounded cards, gradients, glass effects, decorative icons, heavy shadows and dashboard layouts.
- Design for a phone held in one hand first, then expand to desktop.
- Empty states matter. The site must look good with one album and 12 photos, not only when full.

Use Impeccable (https://github.com/pbakaus/impeccable) as the design method. Check its README for current commands. If it is not installed, ask me before installing it. Run `/impeccable init` before design work, use `/impeccable document` to record the design system once it exists, and run its critique and audit steps at the end of each phase that changes the interface. Where its advice conflicts with this document, this document wins.

In phase 1, show me **two or three distinct design directions** for the home page and an album page, viewable on my phone. I choose one before you build further.

## 7. Quality requirements

- WCAG 2.2 AA: contrast, keyboard use, visible focus, and touch targets of at least 44 px.
- On a mid-range phone with a 4G connection, the home page's main image appears within 2.5 seconds and the layout does not jump.
- An album with 1,000 photos scrolls smoothly.
- Interface texts live in translation files. Captions and diary entries stay in the language they were written in.
- Installable on the home screen with its own icon and splash screen. Offline shows the site's frame and a clear message. Do not promise offline sync.
- No third-party tracking.

## 8. Cost

- Before creating any infrastructure, check current official prices and show the expected monthly cost for 1,000, 5,000, 10,000, 25,000 and 50,000 photos. State your assumed file sizes, include the backup copy, and list everything that could cause an unexpected charge.
- Give administrators a page with photo count, storage for originals and display versions, upload activity and estimated monthly cost.
- Add configurable limits in the app: file size, uploads per day and total storage, with a warning before the limit is reached. Limit request rates.
- Be clear about which limits are ours and which are the provider's. Do not claim there is a hard spending cap unless one exists and is configured.

## 9. Phases

Build the risky parts first. Each phase ends with something I can use.

**Phase 1: Plan and direction**
Open questions, architecture, data model, cost estimate, main risks and the design directions.
*Done when:* I have approved the architecture, cost and one design direction.

**Phase 2: One complete path**
Log in, create an album, upload from an iPhone, see the photos in the album and viewer, download an original. Real login, permissions and storage from the start.
*Done when:* I can upload 80 iPhone photos, interrupt the connection halfway, resume, and end up with every photo exactly once. Someone who is not logged in cannot open any image address.

**Phase 3: Safe to use for real**
Home page, invitations and roles, editing, favourites, timeline, bin, backup, export, storage limits, Swedish and English, installation on the home screen.
*Done when:* a restore from backup has been demonstrated, and a family member can upload without help. **We start using the site here.**

**Phase 4: The richer experience**
World map, diary, On this day, remaining gallery views and filters, share links, slideshow, full administration.

**Phase 5: Final polish**
Full accessibility, performance, security and design review. Fix what you find.

## 10. Tests and delivery

Automated tests for permissions, private image access, share link expiry, duplicate detection, interrupted uploads, deletion and recovery, storage limits, and export. Test with real HEIC files; ask me for samples.

Give me a short checklist for what only a person with an iPhone can test.

Deliver a README covering setup, environment variables, deployment, backup and restore. Provide example albums and photos during development, with one command that removes them all.

## 11. Not included

Do not add AI image recognition, comments, social features, public pages or native apps. If you think something important is missing, suggest it rather than building it.
