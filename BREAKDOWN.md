# Grok Bot "plan and book your next trip": frame-by-frame breakdown

Source: whatships.com/videos/grok-bot-travel (original file is `reference_ad.mp4`)
Specs: **36.0 s · 1920×1080 (16:9) · 30 fps · music only, no voiceover**

## Overall formula
1. **Hook:** a giant close-up of the chat box while the prompt types itself.
2. **Feature 1 (flights):** prompt → "Thinking" → result cards → close-up of the details → press the CTA.
3. **Chapter card** ("Book *hotels*") as a kinetic-type transition.
4. **Feature 2 (hotels):** prompt → "On it / Searching" → result card → close-up of the details → Book.
5. **Payoff:** confirmation, then the boarding pass.
6. **Recap collage:** "Enjoy the trip!" with UI fragments from every scene drifting around it.
7. **Tagline:** "Your next trip, handled.", then the **logo** pops in, then the logo + wordmark lockup.

The look: clean vector UI rebuilt in Figma rather than screen recordings. The background is white or very pale blue (~#EAF2FB). Buttons are black pills and the accent is blue. The font is SF Pro or something like Inter. The camera keeps cutting between the **full phone mockup** and **extreme close-ups** of the UI, with smooth zoom and pan moves and ease-in-out. Cuts land on the beat.

## Shot list

| # | Time | Frame | What happens | Camera / motion |
|---|------|-------|--------------|-----------------|
| 0 | 0.0–0.5 | `frames/01` | Thumbnail frame: the end collage ("Enjoy the trip!") | Static. It serves as the poster/thumbnail |
| 1 | 0.5–3.4 | `frames/02`, `03` | Empty input "Message Bot" types out "Find nonstop flights from SFO to LAX". Mic icon, then the send button slides in | Extreme close-up (~6×). The camera pans right with the cursor |
| 2 | 3.4–5.8 | `frames/04` | Phone on pale blue. The user bubble lands, then the logo spins with "Thinking" | Hard zoom-out to the full phone |
| 3 | 5.8–7.0 | `frames/05` | The AI reply text plus a flight card (Recommended / Cheapest tabs, 3 airline rows, "Choose returning flight") | The card grows in from below. The phone drifts up slightly |
| 4 | 7.0–9.5 | `frames/06` | The carousel slides to return flights (Back / Confirm) | Push-in on the card. The phone leaves frame |
| 5 | 9.5–12.0 | `frames/07` | Tab switches Recommended → Cheapest. Rows reorder with animation and the chosen row highlights | Slow pan |
| 6 | 12.0–15.0 | `frames/08` | Flight detail sheet: logo, price, timeline, Bags / Changes / Refunds | Extreme close-up with a vertical scroll |
| 7 | 15.0–16.0 | `frames/09` | Huge "Select flight" button gets **pressed** (scales to ~95% and goes grey at 15.8 s) | Close-up. The press lands on the beat |
| 8 | 16.0–17.3 | `frames/10` | White card: "Book" then "hotels" (in blue), word by word | Kinetic type on white |
| 9 | 17.3–20.3 | `frames/11` | New chat "Find a desert hotel near Joshua Tree…", then "On it.", then "Searching" | Full phone |
| 10 | 20.3–21.5 | `frames/12` | Hotel card: photo, ★4.7, price, "Show map" pill | The card pops up |
| 11 | 21.5–25.0 | `frames/13`, `14` | Hotel details: photo carousel dots, name, $245/night, About, then the price bar "$735 for 3 nights" with **Book** | Extreme close-up with a vertical scroll |
| 12 | 25.0–27.5 | `frames/15` | "You're staying at Hotel Soleil!" with a confirmation card (dates, room, paid) | Full phone, then a zoom into the card |
| 13 | 27.5–29.0 | `frames/16` | "Here's your boarding pass for Friday." with a dark-blue pass and QR | Scroll up inside the chat |
| 14 | 29.0–31.0 | `frames/17` | "Enjoy the trip!" bubble in the center, surrounded by floating fragments (flight row, map, app icon, pass, hotel card) | Fragments drift outward slowly |
| 15 | 31.0–32.3 | `frames/18` | "Your next trip, handled." types on word by word in blue, then turns black | White background |
| 16 | 32.3–33.8 | `frames/19` | The logo mark pops big, then shrinks with a bounce | Centre |
| 17 | 33.8–36.0 | `frames/20` | End card: logo + "Grok Bot" wordmark | Hold. The music tail fades out |

**Audio:** a single rhythmic music track that builds until about 9 s and then turns beat-driven. It cuts silent at about 32.7 s right before the logo hit, then fades out. There's no voiceover and no SFX beyond the music.

## Template for YOUR app (replace the brackets)
| Time | Beat |
|---|---|
| 0–0.5 | Thumbnail: the recap collage + your closing line |
| 0.5–3.5 | Close-up on your input or search box while **[core prompt for feature 1]** types out |
| 3.5–6 | Full phone: your app's "working" state (spinner, logo, "Thinking") |
| 6–12 | Result UI for feature 1. Push in, switch tabs, reorder, highlight |
| 12–16 | Extreme close-up of the detail screen, then a press on the **[main CTA]** |
| 16–17.3 | Chapter card: "[Verb] **[feature 2]**" |
| 17.3–25 | Feature 2: prompt → working → result → detail → CTA |
| 25–29 | Payoff/confirmation screen(s) |
| 29–31 | Recap collage around a friendly closing bubble |
| 31–32.3 | Tagline: "[Your X], handled." |
| 32.3–36 | Logo pop, then the logo + name lockup |
