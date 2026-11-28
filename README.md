# Jholmeter

**Find the jhol before you pay.** Jholmeter checks listing claims against real buyer reviews in English, Hindi, and Hinglish — surfacing the mismatch before checkout.

The hero uses a generated poster image and optionally plays `/public/hero.mp4` when you add a clip. For a muted, looping delivery or unboxing clip, download a licensed free stock video from [Pexels Videos](https://www.pexels.com/videos/) or [Coverr](https://coverr.co/) and save it as `public/hero.mp4`; the still poster remains the fallback.

## Run it

This is a Next.js prototype. Install dependencies with the project package manager, then run the dev server. The built-in cotton kurta and wireless earbuds demos work immediately with no credentials.

For Claude-powered analysis, set `ANTHROPIC_API_KEY` in your local environment or Vercel project environment. The key is read only by the server route (`/api/audit`); it is never sent to the browser. When no key is configured or the AI call fails, the app transparently runs its offline keyword-matching engine.

## How scoring works

For each claim, relevant supporting and contradicting reviews are counted. Buyer backing is `supports / (supports + contradicts) × 100`. Overall Jhol score is the average of `100 − backed %` for claims with evidence. Higher scores mean more return risk: Low (<30), Some (30–54), High (55+). The score is calculated in application code, not by the model. Claims are sorted from least to most backed. In offline mode, review text is matched to claim topics and a focused set of negative terms detects likely contradictions; this is a demo heuristic, not a replacement for semantic review analysis.

## Roadmap

- Store plugin: review the listing at the moment a shopper is deciding.
- Customer-photo vs listing-photo check: flag visual differences between expectation and delivery.
- Public “Jhol-free” badge: reward listings whose claims match buyer experience.
