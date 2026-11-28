# Jholmeter 🔍
**Find the jhol before you pay.**

> *Jhol* (Hindi slang) = a hidden flaw, something fishy.

Jholmeter checks listing claims against real buyer reviews in English, Hindi and Hinglish, and surfaces the mismatch **before checkout**.

Built by **Team Vanta** (Paridhi Jain) for the **Code to Cart: AI × E-commerce Hackathon**, Round 2.

---

## The problem
Most e-commerce returns start the same way: the product didn't match the listing. The proof is already in the reviews, but nobody reads 2,000 of them, especially when half are in Hinglish. Shoppers guess, sellers pay for returns twice, and platforms lose trust.

## The solution
| View | What you get |
|------|--------------|
| **Shopper** | An overall **Jhol score** (0-100), a "% backed by buyers" bar for each claim, and evidence quotes with the contradicting phrase highlighted |
| **Seller** | A ranked **Fix List** with honest rewrites of weak claims and a copy-ready improved listing |

## How AI is used
- **Claude (server-side):** the `/api/audit` route sends the listing claims and the reviews to Claude. It reads Hinglish, ignores reviews that don't mention a claim, and returns structured JSON: supporting and contradicting counts, evidence quotes, and honest rewrites for weak claims.
- **Scoring stays in code, not in the model:** counts come from the AI, but the numbers shown (backed %, Jhol score) are calculated by transparent application code, so results are explainable and reproducible.
- **Safe fallback:** if no API key is set or the AI call fails, the app automatically runs an offline keyword and clause-matching engine, so the demo never breaks. The UI shows which engine produced the result.
- **Privacy:** the API key lives only on the server and is never sent to the browser.

## How scoring works
For each claim, relevant supporting and contradicting reviews are counted.

- Buyer backing = `supports ÷ (supports + contradicts) × 100`
- Overall Jhol score = average of `100 − backed %` across claims that have evidence
- Higher score = more return risk: **Low** (< 30), **Some** (30-54), **High** (55+)
- Claims are sorted from least to most backed

In offline mode, review text is matched to claim topics and a focused set of negative terms detects likely contradictions. This is a demo heuristic, not a replacement for semantic review analysis.

## Run it
This is a Next.js prototype. The built-in cotton kurta and wireless earbuds demos work immediately with no credentials.

```bash
git clone https://github.com/paridhijain5/jholmeter.git
cd jholmeter
pnpm install
pnpm dev
```
Open http://localhost:3000

### Enable Claude-powered analysis
Create `.env.local` in the project root:
```
ANTHROPIC_API_KEY=your_key_here
```
On Vercel, add the same variable under **Project → Settings → Environment Variables**, then redeploy. Never commit your key.

## Tech stack
Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Framer Motion · pnpm · Vercel · Claude API

## Project structure
```
app/            pages, layout and the /api/audit route
components/ui/  reusable UI components
lib/            analysis engine and sample data (listings + reviews)
public/         images and hero assets
```

## Customising the hero video
The hero uses a generated poster image and plays `/public/hero.mp4` if you add a clip. For a muted, looping delivery or unboxing video, download a licensed free stock clip from [Pexels Videos](https://www.pexels.com/videos/) or [Coverr](https://coverr.co/) and save it as `public/hero.mp4`. The still poster remains the fallback.

## Data note
The sample products and their reviews are **written for demo purposes**, not scraped from real customers or stores.

## Roadmap
- **Store plugin:** review the listing at the moment a shopper is deciding.
- **Customer-photo vs listing-photo check:** flag visual differences between expectation and delivery.
- **Public "Jhol-free" badge:** reward listings whose claims match buyer experience.

---
*Built for a more honest internet.*
