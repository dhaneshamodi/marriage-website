# Two Souls, One Journey
## Manan & Dhanesha • Gujarati wedding • February 2027

Product requirements document v1.1 • 14 December 2026

## Purpose

Create an English-language wedding website for Manan and Dhanesha. Before the wedding, visitors can follow the countdown, watch the couple’s cartoon film and browse the ceremonies. After the wedding, the same site becomes a photo album. The site serves one couple and an expected audience of about 400 people.

## Access and publishing

- **Visitors** can read published details, browse photos and play the film without an account. They never need to submit anything.
- **The owner** is the sole editor. A private, password-protected dashboard lets the owner manage every published detail without changing code. There is no public registration.
- **Working assumption** — Anyone with the website link can view published content, including the gallery. Links can be forwarded. Confirm visibility before publishing. Keep drafts, originals and unpublished media private.

## Ceremony schedule

| Date | Ceremony | Visual treatment |
| --- | --- | --- |
| Friday, 19 February 2027 | Haldi | Turmeric yellow and marigolds |
| Sunday, 21 February 2027 | Grah Shanti | Ivory and gold |
| Sunday, 21 February 2027 | Ganesh Sthapana | Vermilion and gold |
| Sunday, 21 February 2027 | Pithi | Yellow and green |
| Monday, 22 February 2027 | Wedding | Burgundy and antique gold |

Keep Haldi and Pithi separate. Group the three ceremonies on 21 February under one date, with individually editable names, times, descriptions, venues and photos. The owner sets their order. Hide any missing details. Confirm preferred English spellings and ceremony order before launch.

## Visitor experience

Use one mobile-friendly page with direct links to Ceremonies, Film and Gallery. Open directly on the couple’s names and wedding date. All sections are readable without playing media.

### 1. Home and countdown

Show “Two Souls, One Journey”, “Manan & Dhanesha”, the wedding date and a real photograph of the couple when available. Display days, hours, minutes and seconds until the wedding.

- Use India Standard Time (Asia/Kolkata) for everyone unless the owner changes the wedding timezone.
- Until the wedding ceremony time is entered, count down to the start of 22 February and label it “Until our wedding day”. With a confirmed wedding time, label the countdown “Until our wedding ceremony”. Times for earlier events never change this countdown.
- At zero, show “It’s our wedding day!” for the rest of 22 February. From 23 February, show “Our wedding memories” and feature the gallery. Never display negative values.
- Recalculate when a visitor returns to the tab. The owner can preview each state before launch.

### 2. Ceremonies

Show the three dates in chronological order. Each ceremony has a short owner-written description and optional time, venue and cover photo. Link to its gallery when published photos exist.

### 3. Cartoon film

Feature an original, short animated film of Manan and Dhanesha. Suggested scenes follow the couple from Haldi through the three ceremonies on 21 February to the wedding. Close with their names and wedding date. Use owner-approved likenesses and clothing references. Avoid inventing personal history.

The owner uploads a finished film, poster and optional English captions. Visitors control playback, sound and fullscreen. Load the video only on demand. Hide this section and its navigation link until published. Film production is a separate creative deliverable from the website player.

### 4. Photo gallery

Show published photos in the owner’s chosen order. Offer All, Haldi, Grah Shanti, Ganesh Sthapana, Pithi and Wedding filters. Hide empty filters. Open a full-screen viewer with swipe, arrow keys, close button and Escape support. Closing returns visitors to their previous scroll position. Hide the gallery until the first photo is published.

## Publishing before all media is ready

| Missing content | What visitors see |
| --- | --- |
| Couple portrait | Names and wedding date framed by a traditional floral border |
| Ceremony photos | Date, ceremony name and available details in the ceremony colours |
| Film poster | A title card with the couple’s names |
| Wedding photos after 22 February | Published photos from earlier ceremonies, or the ceremony timeline if the gallery is empty |

## Owner dashboard

1. Sign in and edit names, dates, timezone, ceremony details, homepage text and couple portrait.
2. Select a ceremony and upload multiple photos. Show thumbnail previews, animated progress, individual errors and retry for failed files. Preserve successful uploads.
3. Add captions and alternative text, reorder images, choose covers and replace the film or poster.
4. Save as draft, preview on mobile and desktop, then publish selected items. Changes to drafts leave the current public version intact.
5. Unpublish immediately from the site or confirm permanent deletion. Warn that previously downloaded copies cannot be recalled.

### Upload and publication rules

- Show accepted formats and size limits before file selection. A failed upload stays private and shows the owner how to fix it.
- Keep each photo associated with its ceremony even if the owner renames or reorders that ceremony.
- Let the owner preview a replacement film before publishing it. If the upload fails, keep the current film available.
- When the last published item in a section is removed, update the navigation and any ceremony links that pointed to it.

## Design and quality

- Use royal Gujarati styling and real photographs throughout the site. Reserve cartoon characters and illustrations exclusively for the wedding video. Use a photographic or typography-only video poster. Use an ivory background, burgundy headings, gold borders, toran decorations and subtle bandhani patterns. Keep text on plain, high-contrast surfaces.
- Use gentle petal movement, a photo fade-in and soft gallery transitions. Respect reduced-motion preferences. Avoid autoplay audio and blocking introductions.
- Support phone screens from 320 px wide, tablets and desktops. Test Android Chrome and iPhone Safari. Provide keyboard navigation, visible focus and accessible media controls.
- Serve responsive thumbnails, lazy-load offscreen images and reserve image space to prevent layout shifts. Target a largest contentful paint of 2.5 seconds or less at the 75th percentile on mobile.
- Enforce owner-only writes on the server and in storage. Validate upload types and sizes, strip GPS metadata from public images and back up content before launch. Verify a restore.

## Excluded from scope

Invitations, guest accounts, guest uploads, guest contributions, guestbooks, RSVP, multilingual support, live photo walls, accommodation, games and support for multiple weddings.

## Release checks

- Verify that cartoon imagery appears only during film playback. Check the homepage, ceremony cards, gallery, video poster and loading states.
- Verify that uploading a replacement film and cancelling before publication leaves the published film unchanged.

- A signed-out visitor can view published content without prompts. Direct attempts to edit, upload or read drafts fail.
- All five ceremonies appear under the correct three dates. Changing the order on 21 February leaves the other dates unchanged.
- Test the countdown before, at and after the target, including from a device outside India.
- Upload a batch containing an invalid file, retry the failed item and verify that successful photos appear only once after publication.
- Verify that draft, published and unpublished photos and films have the expected visibility in a separate signed-out browser.
- Check the site with no media, a populated gallery, a slow connection and reduced motion enabled.

## Decisions and assets needed before launch

Confirm gallery visibility, ceremony spellings and order, exact times, and any venues the owner wants displayed. Collect approved portrait references, gallery photos, the cartoon film and its poster. The site can launch before the film or gallery is ready.
