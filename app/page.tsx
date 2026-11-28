'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Battery, Check, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck, Heart, Headphones, Moon, PackageCheck, ScanSearch, Search, ShieldCheck, Shirt, Sparkles, Star, Sun, X } from 'lucide-react'

type Product = { id: string; name: string; category: string; price: string; initial: string; color: string; claims: string[]; reviews: string[] }
type ClaimResult = { claim: string; supports: number; contradicts: number; gap: string; evidence: string[]; backed: number }
type Audit = { claims: ClaimResult[]; fixes: { line: string; problem: string; rewrite: string }[]; summary: string; score: number; engine: string }

const products: Product[] = [
  { id: 'kurta', name: 'Everyday Cotton Kurta Set', category: 'WOMEN · CLOTHING', price: '₹1,499', initial: 'K', color: 'saffron', claims: ['100% breathable pure cotton', 'True to size with a relaxed fit', 'Colour stays vibrant after every wash', 'Soft, premium fabric for all-day comfort'], reviews: ['Bahut sundar set hai, cotton feels soft and breathable. Worth the price!', 'Size thoda chhota laga, usually M leti hu but this feels like S.', 'Colour is lovely but first wash ke baad halka sa fade ho gaya.', 'Fabric is comfortable for daily wear, not too thick. Nice in summer.', 'Fit is quite tight around the shoulders. Order one size up.', 'The material feels okay, but definitely not 100% cotton — thoda synthetic feel hai.', 'After two washes colour has faded noticeably. Disappointed.', 'Looks exactly like the photos. Stitching is neat and fabric is soft.', 'Kurta shrunk a little after washing, sleeves are shorter now.', 'Lightweight and comfy. Good value, but sizing runs small.'] },
  { id: 'buds', name: 'SonicBeat Pro Wireless Earbuds', category: 'ELECTRONICS · AUDIO', price: '₹2,299', initial: 'S', color: 'lavender', claims: ['30-hour total battery life', 'Crystal-clear calls with noise cancellation', 'Instant, stable Bluetooth 5.3 connection', 'Deep bass, studio-quality sound'], reviews: ['Battery 12-13 ghante hi chala, 30 hours nahi. Case needs charging every day.', 'Sound quality is decent for the price, bass is punchy.', 'Calls are not clear outside. Background noise bahut aata hai.', 'Bluetooth disconnects randomly, especially when phone is in pocket.', 'Battery barely lasts 4 hours on one charge, case gives maybe two extra charges.', 'ANC is basically not there, still hear traffic clearly.', 'Pairing was instant and easy. Connection stable at home.', 'Bass is heavy but vocals sound muddy. Not studio quality at all.', 'Left earbud stopped working after 3 weeks. Customer support was slow.', 'Comfortable fit, sound is okay. Battery lasts around 5 hours per charge.'] },
]

const productGallery: Record<string, { cover: string; photos: string[]; rating: string; subtitle: string }> = {
  kurta: { cover: '/kurta-editorial.png', photos: ['/kurta-lookbook.png', '/kurta-flatlay.png', '/kurta-detail.png', 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80'], rating: '4.2', subtitle: 'A light, everyday set in breathable cotton.' },
  buds: { cover: '/earbuds-editorial.png', photos: ['/earbuds-detail.png', '/earbuds-lifestyle.png', 'https://images.unsplash.com/photo-1605464315542-bda3e2f4e605?auto=format&fit=crop&w=700&q=80', 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=700&q=80'], rating: '3.8', subtitle: 'Wireless sound, tuned for everyday listening.' },
}

const negative = /\b(tight|chhota|small|short|fade|faded|shrink|shrunk|disconnect|disconnects|randomly|muddy|unclear|not clear|not there|barely|only|stopped|slow|synthetic|disappoint|ghante hi|not 100%|runs small|noisy|weak|poor)\b/i
const positive = /\b(soft|breathable|comfortable|comfy|lovely|nice|worth|stable|instant|clear|punchy|good|vibrant|exactly|neat|decent|easy|premium|great|excellent|lightweight)\b/i

function fallbackAudit(claims: string[], reviews: string[]): Audit {
  const analyzed = claims.map((claim) => {
    const words = claim.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !['with', 'that', 'after', 'every', 'from', 'hours', 'quality'].includes(w))
    const matches = reviews.filter((review) => {
      const text = review.toLowerCase()
      return words.some((word) => text.includes(word) || (word.endsWith('s') && text.includes(word.slice(0, -1)))) ||
        ((/size|fit|true to size/i.test(claim)) && /size|fit|tight|small|chhota/i.test(text)) ||
        ((/colour|color|wash/i.test(claim)) && /colour|color|wash|fade|faded/i.test(text)) ||
        ((/battery|hour/i.test(claim)) && /battery|charge|hours|ghante/i.test(text)) ||
        ((/call|noise/i.test(claim)) && /call|noise|clear|anc/i.test(text)) ||
        ((/sound|bass|audio/i.test(claim)) && /sound|bass|audio|vocals/i.test(text)) ||
        ((/cotton|fabric|breathable|soft/i.test(claim)) && /cotton|fabric|soft|synthetic|breathable/i.test(text))
    })
    const supportReviews = matches.filter((review) => positive.test(review) && !negative.test(review))
    const contraryReviews = matches.filter((review) => negative.test(review))
    const relevant = matches.slice(0, 3)
    const total = supportReviews.length + contraryReviews.length
    const backed = total ? Math.round((supportReviews.length / total) * 100) : 0
    let gap = relevant.length ? (contraryReviews.length ? `${contraryReviews.length} of ${total} relevant reviews flag a mismatch.` : `${supportReviews.length} buyers describe this positively.`) : 'No clear buyer evidence found for this claim yet.'
    return { claim, supports: supportReviews.length, contradicts: contraryReviews.length, gap, evidence: relevant.slice(0, 2), backed }
  }).sort((a, b) => a.backed - b.backed)
  const withEvidence = analyzed.filter((claim) => claim.supports + claim.contradicts > 0)
  const score = withEvidence.length ? Math.round(withEvidence.reduce((sum, claim) => sum + (100 - claim.backed), 0) / withEvidence.length) : 0
  const fixes = analyzed.filter((claim) => claim.contradicts > 0).map((claim) => ({ line: claim.claim, problem: claim.gap, rewrite: honestRewrite(claim.claim) }))
  return { claims: analyzed, fixes, score, summary: score >= 55 ? 'Buyer feedback points to a meaningful mismatch. Check the claims below before you buy.' : score >= 30 ? 'Some listing details do not fully line up with buyer experiences.' : 'Most reviewed details look consistent with buyer experiences.', engine: 'Offline analysis' }
}

function honestRewrite(line: string) {
  if (/battery|hour/i.test(line)) return 'Up to 5 hours of playback per charge; actual battery life varies by volume and usage.'
  if (/size|fit/i.test(line)) return 'Fit may run small; please check the size chart and consider sizing up.'
  if (/colour|color|wash/i.test(line)) return 'Wash separately on a gentle cycle; slight colour variation may occur over time.'
  if (/call|noise|cancel/i.test(line)) return 'Suitable for everyday calls; noise reduction may vary by environment.'
  if (/sound|bass/i.test(line)) return 'Enjoy bass-forward everyday audio, tuned for casual listening.'
  return 'Made for everyday use. See buyer reviews for details on fit, feel, and care.'
}

function scoreLabel(score: number) { return score < 30 ? 'Low' : score < 55 ? 'Some' : 'High' }

function DecorativeSvg({ className, viewBox, children }: { className: string; viewBox: string; children: React.ReactNode }) {
  return <svg className={`decor-svg ${className}`} viewBox={viewBox} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
}

export default function Home() {
  const [productId, setProductId] = useState(products[0].id)
  const [view, setView] = useState<'shopper' | 'seller'>('shopper')
  const [custom, setCustom] = useState(false)
  const [claimsText, setClaimsText] = useState('')
  const [reviewsText, setReviewsText] = useState('')
  const [audit, setAudit] = useState<Audit | null>(null)
  const [busy, setBusy] = useState(false)
  const [engine, setEngine] = useState('Offline analysis')
  const [dark, setDark] = useState(false)
  const [copied, setCopied] = useState(false)
  const [activeSegment, setActiveSegment] = useState<'product' | 'listing' | 'reviews' | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanStep, setScanStep] = useState(0)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [cardOffset, setCardOffset] = useState(0)
  const [activePin, setActivePin] = useState<number | null>(null)
  const resultsRef = useRef<HTMLElement>(null)
  const product = products.find((item) => item.id === productId) ?? products[0]
  const saved = savedId === productId
  const gallery = productGallery[product.id]
  const claims = custom ? claimsText.split('\n').map((s) => s.trim()).filter(Boolean) : product.claims
  const reviews = custom ? reviewsText.split('\n').map((s) => s.trim()).filter(Boolean) : product.reviews
  const improvedText = useMemo(() => (audit?.fixes ?? []).map((fix) => fix.rewrite).join('\n'), [audit])

  useEffect(() => {
    setDark(window.matchMedia('(prefers-color-scheme: dark)').matches)
  }, [])

  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.scrollY
      setScrolled(scrollY > 330)
      document.documentElement.style.setProperty('--decor-parallax', `${-scrollY * 0.15}px`)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const doodles = document.querySelectorAll('.scroll-doodle')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('doodle-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.15 })
    doodles.forEach((doodle) => observer.observe(doodle))
    return () => observer.disconnect()
  }, [audit])

  async function runAudit() {
    if (!claims.length || !reviews.length) return
    setBusy(true)
    const offline = fallbackAudit(claims, reviews)
    setAudit(offline)
    setEngine('Offline analysis')
    try {
      const response = await fetch('/api/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ claims, reviews }) })
      if (response.ok) {
        const data = await response.json()
        if (Array.isArray(data.claims)) {
          const claimsWithScores = data.claims.map((item: Omit<ClaimResult, 'backed'>) => ({ ...item, backed: (item.supports + item.contradicts) ? Math.round(item.supports / (item.supports + item.contradicts) * 100) : 0 })).sort((a: ClaimResult, b: ClaimResult) => a.backed - b.backed)
          const relevant = claimsWithScores.filter((item: ClaimResult) => item.supports + item.contradicts > 0)
          const score = relevant.length ? Math.round(relevant.reduce((sum: number, item: ClaimResult) => sum + 100 - item.backed, 0) / relevant.length) : 0
          setAudit({ ...data, claims: claimsWithScores, score })
          setEngine('Claude Sonnet · AI analysis')
        }
      }
    } catch { /* Offline results are already rendered for a reliable demo. */ }
    setBusy(false)
  }

  async function handleRun() {
    if (!claims.length || !reviews.length) {
      setActiveSegment(!claims.length ? 'listing' : 'reviews')
      return
    }
    setActiveSegment(null)
    setScanning(true)
    setScanStep(0)
    const pendingAudit = runAudit()
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    for (let step = 1; step <= Math.min(claims.length, 4); step += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 620))
      setScanStep(step)
    }
    setScanning(false)
    await pendingAudit
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
  }

  function skipScan() {
    setScanning(false)
    setScanStep(claims.length)
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
  }

  async function copyImproved() {
    await navigator.clipboard.writeText(improvedText)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  async function copyFix(text: string) {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  function chooseProduct(id: string) {
    setProductId(id)
    setCustom(false)
    setAudit(null)
    setActiveSegment(null)
  }

  function selectCustom() {
    setCustom(true)
    setAudit(null)
    setActiveSegment(null)
  }

  const visibleCards = cardOffset ? [...products.slice(cardOffset), ...products.slice(0, cardOffset)] : products
  const scanOutcomes = scanning ? fallbackAudit(claims, reviews).claims.map((item) => item.backed >= 50) : []
  const tickerRows = fallbackAudit(claims, reviews).claims.filter((item) => item.evidence.length > 0).slice(0, 4)

  return (
    <div className={`app-shell${dark ? ' dark-mode' : ''}`} data-mood={custom ? 'spring' : product.id === 'kurta' ? 'festive' : 'neon'} data-verdict={scanning || !audit ? 'idle' : audit.score < 30 ? 'safe' : audit.score < 55 ? 'caution' : 'risk'} data-scanning={scanning}>
      <header className="site-nav">
        <a className="wordmark" href="#top" aria-label="Jholmeter home">Jholmeter<span>.</span><svg className="doodle-svg wordmark-doodle scroll-doodle" viewBox="0 0 160 48" aria-hidden="true" focusable="false"><path className="doodle-path" d="M8 27C10 8 35 5 72 7c43-3 75 2 78 19 4 17-24 18-68 17C36 47 5 44 8 27Z" /></svg></a>
        <div className="nav-center"><span className="nav-trust"><span className="live-dot" /> Better decisions, fewer returns</span></div>
        <div className="nav-actions"><button className="icon-button" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button><a className="nav-about" href="#how-it-works">How it works <ArrowUpRight size={14} /></a></div>
      </header>

      {scrolled && <div className="compact-search" role="region" aria-label="Quick product audit"><a className="compact-brand" href="#top">Jholmeter<span>.</span></a><SearchBar product={product} custom={custom} claimsText={claimsText} reviewsText={reviewsText} activeSegment={activeSegment} setActiveSegment={setActiveSegment} setClaimsText={setClaimsText} setReviewsText={setReviewsText} onChooseProduct={chooseProduct} onSelectCustom={selectCustom} onRun={handleRun} disabled={busy || scanning} compact /></div>}

      <main id="top">
        <section className={`hero${scrolled ? ' hero-scrolled' : ''}`} aria-label="Jholmeter introduction">
          <div className="hero-copy-panel">
            <DecorativeSvg className="kurta-outline" viewBox="0 0 360 700"><path d="M179 34c0-14 11-23 23-19 11 4 12 15 4 23l-25 23-89 48-44 59 54 39 24-25 10 428c48 23 96 23 144 0l10-428 24 25 54-39-44-59-89-48-31-23" /><path d="M92 109l45 65-36 78m167-143-45 65 36 78M143 209l36 45 37-45M179 254v313m-50 45c28-8 73-8 102 0" /><path d="M123 179l-18 249m150-249 18 249" /></DecorativeSvg>
            <svg className="doodle-svg hero-arrow-doodle scroll-doodle" viewBox="0 0 260 95" aria-hidden="true" focusable="false"><path className="doodle-path" d="M8 72C61 80 112 60 154 34c21-13 43-20 72-17m-17-11 19 10-13 16" /><text x="22" y="59">paste a link</text></svg>
            <div className="hero-content">
              <div className="hero-kicker"><span /> A MORE HONEST WAY TO SHOP</div>
              <h1>Find the <mark>jhol</mark><br />before you <span className="hero-pay">pay.</span></h1>
              <p>The reviews already know. We read between the lines so you can shop with confidence.</p>
              <div className="hero-search-row"><SearchBar product={product} custom={custom} claimsText={claimsText} reviewsText={reviewsText} activeSegment={activeSegment} setActiveSegment={setActiveSegment} setClaimsText={setClaimsText} setReviewsText={setReviewsText} onChooseProduct={chooseProduct} onSelectCustom={selectCustom} onRun={handleRun} disabled={busy || scanning} /></div>
              <div className="hero-proof"><span><ShieldCheck size={15} /> Independent buyer evidence</span><i /> <span>English · Hindi · Hinglish</span></div>
            </div>
          </div>
          <div className="hero-visual">
            <DecorativeSvg className="hanger-outline" viewBox="0 0 220 170"><path d="M104 35c0-12 10-20 21-16 10 3 11 14 3 20l-19 15-82 46c-7 4-4 14 4 14h157c8 0 11-10 4-14L110 54" /><path d="M29 100l81 46 81-46" /></DecorativeSvg>
            <DecorativeSvg className="earbud-outline" viewBox="0 0 260 180"><path d="M41 108c-12-28 0-59 26-68 25-9 52 5 60 29 9 27-4 54-29 63-25 8-48 0-57-24Z" /><path d="M78 52c11 8 16 21 14 35l-8 38m55-33c17-14 39-18 58-8 20 10 29 31 20 51-10 20-31 26-51 17" /><path d="M182 117c-7 16-20 27-37 34" /></DecorativeSvg>
            <svg className="doodle-svg panel-sparkle sparkle-one scroll-doodle" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path className="doodle-path" d="M24 2c2 14 7 19 22 22-15 3-20 8-22 22C21 32 16 27 2 24 16 21 21 16 24 2Z" /></svg>
            <svg className="doodle-svg panel-sparkle sparkle-two scroll-doodle" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path className="doodle-path" d="M16 2c1 9 5 13 14 14-9 1-13 5-14 14C15 21 11 17 2 16 11 15 15 11 16 2Z" /></svg>
            <div className="hero-visual-tint" />
            <div className="hero-media" aria-hidden="true"><img className="hero-poster" src="/jholmeter-hero.png" alt="" /><video className="hero-video" muted autoPlay loop playsInline poster="/jholmeter-hero.png" preload="none"><source src="/hero.mp4" type="video/mp4" /></video></div>
            <div className="hero-wash" />
            <div className="review-bubbles" aria-label="Buyer review highlights">{product.reviews.filter((review) => negative.test(review)).slice(0, 4).map((review, index) => <blockquote className={`review-bubble bubble-${index + 1}`} key={`${review}-${index}`} style={{ animationDelay: `${index * .55}s` }}><span>{review}</span><i>Jhol</i></blockquote>)}</div>
            <a className="hero-scroll" href="#discover"><span>SCROLL TO DISCOVER</span><ArrowDown size={15} /></a>
            <div className="hero-caption">REAL PEOPLE. REAL REVIEWS. LESS GUESSWORK.</div>
          </div>
        </section>

        <section className="claim-ticker" aria-label="Listing claims compared with buyer reviews"><svg className="torn-paper-edge ticker-edge" viewBox="0 0 1200 16" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="ticker-scallop" width="24" height="16" patternUnits="userSpaceOnUse"><path d="M0 16Q12 0 24 16V16H0Z" fill="currentColor" /></pattern></defs><rect width="1200" height="16" fill="url(#ticker-scallop)" /></svg><div className="ticker-heading"><span>LISTING SAYS</span><ArrowRight size={14} /><span>BUYERS SAY</span></div><div className="ticker-window"><div className="ticker-track">{[...tickerRows, ...tickerRows].map((item, index) => <div className="ticker-pair" key={`${item.claim}-${index}`}><strong>{item.claim}</strong><ArrowRight size={14} /><span>{item.evidence[0]}</span></div>)}</div></div></section>

        <section className="discover-section content-width" id="discover">
          <DecorativeSvg className="parcel-outline" viewBox="0 0 260 230"><path d="M32 70l97-42 99 42v112l-99 34-97-34V70Z" /><path d="M32 70l97 43 99-43m-99 43v103m-43-137 43 22 44-22m-44-22v44m-24-56 24 12 24-12" /></DecorativeSvg>
          <DecorativeSvg className="shopping-bag-outline" viewBox="0 0 220 250"><path d="M42 82h136l-12 139H54L42 82Z" /><path d="M74 86V60c0-26 16-43 36-43s36 17 36 43v26M79 112v20m62-20v20" /></DecorativeSvg>
          <div className="section-intro"><div className="section-title-wrap"><div><span className="eyebrow-label">A LITTLE LESS JHOL</span><h2>Start with a product.<br /><em>We’ll find the proof.</em></h2><svg className="doodle-svg title-zigzag scroll-doodle" viewBox="0 0 260 18" aria-hidden="true" focusable="false"><path className="doodle-path" d="M2 12l13-7 10 8 15-9 12 8 14-7 12 8 15-9 12 8 14-7 12 8 14-9 12 7 14-7 13 8 13-7 14 7 15-7 14 7 13-6 14 7 13-6 14 7 15-8 13 8 13-7 14 7 15-7 14 7" /></svg></div></div><div className="carousel-controls"><button aria-label="Previous products" onClick={() => setCardOffset((cardOffset + products.length - 1) % products.length)}><ArrowLeft size={16} /></button><button aria-label="Next products" onClick={() => setCardOffset((cardOffset + 1) % products.length)}><ArrowRight size={16} /></button></div></div>
          <div className="product-rail">
            {visibleCards.map((item) => <ProductCard key={item.id} product={item} selected={!custom && item.id === productId} saved={savedId === item.id} scoreOverride={!custom && !scanning && audit && item.id === productId ? audit.score : undefined} onChoose={() => chooseProduct(item.id)} onSave={() => setSavedId(savedId === item.id ? null : item.id)} />)}
            <button className="add-card" onClick={selectCustom}><span className="add-ring">＋</span><strong>Something else?</strong><span>Bring your own listing</span><small>PASTE CLAIMS & REVIEWS <ArrowUpRight size={12} /></small></button>
          </div>
          <p className="rail-caption"><ShieldCheck size={14} /> Demo reviews are clearly marked. Bring your own to check a real listing.</p>
        </section>

        {audit && <section className="results-section content-width" ref={resultsRef} aria-live="polite" data-score={audit.score}>
          <svg className="torn-paper-edge results-edge" viewBox="0 0 1200 16" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="results-scallop" width="24" height="16" patternUnits="userSpaceOnUse"><path d="M0 16Q12 0 24 16V16H0Z" fill="currentColor" /></pattern></defs><rect width="1200" height="16" fill="url(#results-scallop)" /></svg>
          <DecorativeSvg className="price-tag-outline" viewBox="0 0 250 330"><path d="M126 24V62M52 66h146l31 52v162H21V118l31-52Z" /><path d="m52 66 31 52h146M21 118h62m75 42h18m-18 28h18" /><circle cx="126" cy="89" r="7" /></DecorativeSvg>
          <DecorativeSvg className="magnifier-outline" viewBox="0 0 220 220"><circle cx="91" cy="86" r="55" /><path d="m130 126 57 57M66 88c0-18 11-32 27-38" /></DecorativeSvg>
          <div className="results-heading"><div><span className="eyebrow-label">THE BUYER REALITY CHECK <b>·</b> {engine}</span><h2>{view === 'shopper' ? 'The details behind the listing.' : 'A clearer promise starts here.'}</h2><svg className="doodle-svg title-zigzag results-title-zigzag scroll-doodle" viewBox="0 0 340 18" aria-hidden="true" focusable="false"><path className="doodle-path" d="M2 12l13-7 10 8 15-9 12 8 14-7 12 8 15-9 12 8 14-7 12 8 14-9 12 7 14-7 13 8 13-7 14 7 15-7 14 7 13-6 14 7 13-6 14 7 15-8 13 8 13-7 14 7 15-7 14 7 13-6 14 7 15-7 14 7" /></svg><p>{view === 'shopper' ? audit.summary : 'A thoughtful edit today can mean fewer surprises at the door.'}</p></div><a href="#discover" className="back-to-products"><ArrowLeft size={14} /> Change product</a></div>
          <div className="results-layout">
            <div className="results-main">
              {view === 'shopper' ? <div className="shopper-details"><aside className="claim-rail"><span className="eyebrow-label">PRODUCT AUTOPSY</span><div className="listing-section-head"><div><span className="eyebrow-label">THE PROMISES</span><h3>What the listing promises</h3></div><span className="claim-count">{audit.claims.length} CLAIMS CHECKED</span></div><div className="claim-breakdown">{audit.claims.map((item, index) => <ClaimRow key={`${item.claim}-${index}`} item={item} index={index} scanning={scanning} stamped={scanStep >= index + 1} />)}</div></aside><div className="autopsy-content">
              <div className="gallery-grid" aria-label={`${product.name} product photos`}><figure className="gallery-lead"><img src={gallery.cover} alt={`${product.name}, product view`} /><figcaption><span>LISTING PHOTO</span><strong>What the listing shows</strong></figcaption>{audit.claims.slice(0, 4).map((item, index) => <button key={`${item.claim}-${index}`} className={`photo-pin pin-${index + 1}${activePin === index ? ' pin-active' : ''}${scanning && scanStep >= index + 1 ? ' pin-dropped' : ''}`} onClick={() => setActivePin(activePin === index ? null : index)} aria-label={`Open claim pin ${index + 1}: ${item.claim}`} aria-expanded={activePin === index}>{String(index + 1).padStart(2, '0')}</button>)}{activePin !== null && audit.claims[activePin] && <div className="pin-callout" role="dialog" aria-label="Claim detail"><button onClick={() => setActivePin(null)} aria-label="Close claim detail"><X size={13} /></button><span>LISTING CLAIM</span><del>{audit.claims[activePin].claim}</del><p>{audit.claims[activePin].gap}</p></div>}{scanning && <div className="photo-scan-sweep" aria-hidden="true" />}{scanning && <div className="photo-scan-overlay"><ScanExperience claims={claims} outcomes={scanOutcomes} step={scanStep} onSkip={skipScan} compact /></div>}</figure>{gallery.photos.map((src, index) => <figure key={src} className="gallery-small"><img src={src} alt={`${product.name}, detail ${index + 1}`} loading="lazy" /></figure>)}<div className="gallery-count"><span>01</span> / 05 <span className="gallery-count-line" /></div></div>
              <div className="listing-title-row"><div><span className="product-category">{product.category}</span><h3>{custom ? 'Your listing, decoded' : product.name}</h3><p><Star size={14} fill="currentColor" /> {gallery.rating} <span>·</span> <span>Sample reviews</span> <span>·</span> <span>{product.price}</span></p></div><button className={`save-listing${saved ? ' saved' : ''}`} onClick={() => setSavedId(saved ? null : productId)} aria-label={saved ? 'Remove from saved items' : 'Save listing'}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}</button></div>


              <div className="buyer-split"><div className="buyer-panel loved-panel"><div className="split-heading"><span className="split-icon loved-icon"><Check size={15} /></span><div><span className="eyebrow-label">THE GOOD STUFF</span><h4>What buyers loved</h4></div></div><ul>{audit.claims.filter((item) => item.supports > 0).slice(0, 3).map((item, index) => <li key={`${item.claim}-${index}`}>{item.gap}</li>)}{audit.claims.every((item) => item.supports === 0) && <li>Not enough positive buyer evidence yet.</li>}</ul></div><div className="buyer-panel overpromise-panel"><div className="split-heading"><span className="split-icon overpromise-icon"><ArrowUpRight size={15} /></span><div><span className="eyebrow-label">THE MISMATCHES</span><h4>Where it overpromises</h4></div></div><ul>{audit.claims.filter((item) => item.contradicts > 0).slice(0, 3).map((item, index) => <li key={`${item.claim}-${index}`}><strong>{item.claim}</strong><span>{item.gap}</span></li>)}{audit.claims.every((item) => item.contradicts === 0) && <li>No clear contradictions found in the reviews.</li>}</ul></div></div>

              <section className="reviews-section"><div className="listing-section-head"><div><span className="eyebrow-label">THE WORD ON THE STREET</span><h3>Buyers, in their own words</h3></div><span className="claim-count">{reviews.length} SAMPLE REVIEWS</span></div><div className="review-grid">{audit.claims.flatMap((item, claimIndex) => item.evidence.slice(0, 2).map((quote, quoteIndex) => ({ item, quote, claimIndex, quoteIndex }))).slice(0, 6).map(({ item, quote, claimIndex, quoteIndex }) => <ReviewCard key={`${item.claim}-${quoteIndex}`} quote={quote} claim={item} index={claimIndex + quoteIndex} />)}</div></section>
              </div></div> : <SellerView audit={audit} improvedText={improvedText} copied={copied} onCopy={copyImproved} onCopyFix={copyFix} />}
            </div>

            <aside className="jhol-aside"><div className="jhol-card" data-scanning={scanning}><div className="jhol-card-top"><span className="eyebrow-label">JHOLMETER SCORE</span><span className="live-status"><span /> LIVE AUDIT</span></div><Gauge score={scanning ? 0 : audit.score} /><div className={`risk-pill risk-${scoreLabel(audit.score).toLowerCase()}`}><span />{scoreLabel(audit.score)} jhol <i>·</i> {audit.score >= 55 ? 'High return risk' : audit.score >= 30 ? 'Some return risk' : 'Low return risk'}</div><p className="risk-explain">{audit.score >= 55 ? 'Several product claims differ from what buyers describe.' : audit.score >= 30 ? 'A few details are worth a closer look before you buy.' : 'The listing mostly lines up with the buyer experience.'}</p><div className="aside-divider" /><button className="run-again" onClick={handleRun} disabled={busy || scanning}><ScanSearch size={16} /> {busy ? 'Checking reviews…' : 'Run Jholmeter again'}</button><div className="aside-toggle" role="group" aria-label="Choose Shopper or Seller view"><button className={view === 'shopper' ? 'active' : ''} onClick={() => setView('shopper')}>Shopper view</button><button className={view === 'seller' ? 'active' : ''} onClick={() => setView('seller')}>Seller view</button></div><p className="score-note"><CircleHelp size={13} /> Score is calculated from buyer-backed claims.</p></div><div className="aside-proof"><PackageCheck size={17} /><p><strong>Shop with context.</strong><span>Evidence first. Checkout second.</span></p><ChevronRight size={15} /></div></aside>
          </div>
          <div className="results-foot"><Sparkles size={14} /><span>Score = average of (100 − buyer-backed %) for claims with evidence.</span><span className="foot-divider">·</span><span>{engine === 'Offline analysis' ? 'Smart keyword matching keeps this demo working offline.' : 'AI-reviewed in English, Hindi & Hinglish.'}</span></div>
        </section>}

        <section id="how-it-works" className="how-section content-width"><div><span className="eyebrow-label">GOOD TO KNOW</span><h2>Good shopping starts<br /><em>with good questions.</em></h2></div><div className="how-steps"><div><span>01</span><div><strong>Pick a product</strong><p>Start with a sample or bring your own listing and reviews.</p></div></div><div><span>02</span><div><strong>We read the fine print</strong><p>Claims are matched against what buyers actually say.</p></div></div><div><span>03</span><div><strong>Know before you go</strong><p>See the gaps, the receipts, and a fairer version of the promise.</p></div></div></div></section>
      </main>

      {audit && <div className="mobile-score-bar"><div className="mobile-score"><Gauge score={scanning ? 0 : audit.score} small /><span><strong>{scoreLabel(audit.score)} jhol</strong><small>Jholmeter score</small></span></div><button onClick={() => { setView(view === 'shopper' ? 'seller' : 'shopper'); resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{view === 'shopper' ? 'Seller view' : 'Shopper view'} <ArrowUpRight size={14} /></button></div>}
      {copied && <div className="toast-message" role="status"><Check size={16} /> Copied to clipboard</div>}
      <footer className="site-footer"><div className="footer-cutline" aria-hidden="true"><svg viewBox="0 0 28 22"><circle cx="6" cy="5" r="3" /><circle cx="6" cy="17" r="3" /><path d="m8 7 15 8m-15 0 15-8m-2-1 3-3m-3 13 3 3" /></svg><span>CUT HERE</span></div><DecorativeSvg className="sneaker-outline" viewBox="0 0 300 150"><path d="M26 94c25-2 48-13 65-31l25-29 27 9 12 32 52 20 49 9 18 20H34c-13 0-18-14-8-30Z" /><path d="m94 63 42 26m-25-41 42 25m-20-33 45 36m-95 20 54 1m-86 19h217m-104-60 17-20" /></DecorativeSvg><a className="footer-brand" href="#top">Jholmeter<span>.</span></a><span>Team Vanta <i>·</i> Code to Cart <i>·</i> Reviews are demo data</span><a href="#top">Back to top <ArrowUpRight size={13} /></a></footer>
    </div>
  )
}

function SearchBar({ product, custom, claimsText, reviewsText, activeSegment, setActiveSegment, setClaimsText, setReviewsText, onChooseProduct, onSelectCustom, onRun, disabled, compact = false }: { product: Product; custom: boolean; claimsText: string; reviewsText: string; activeSegment: 'product' | 'listing' | 'reviews' | null; setActiveSegment: (segment: 'product' | 'listing' | 'reviews' | null) => void; setClaimsText: (value: string) => void; setReviewsText: (value: string) => void; onChooseProduct: (id: string) => void; onSelectCustom: () => void; onRun: () => void; disabled: boolean; compact?: boolean }) {
  const segment = (name: 'product' | 'listing' | 'reviews', label: string, value: string, icon: React.ReactNode) => <button className={`search-segment ${activeSegment === name ? 'segment-active' : ''}`} onClick={() => setActiveSegment(activeSegment === name ? null : name)} aria-expanded={activeSegment === name} aria-haspopup="dialog"><span className="search-segment-icon">{icon}</span><span className="segment-copy"><strong>{label}</strong><small>{value}</small></span><ChevronDown size={14} /></button>
  return <div className={`search-shell${compact ? ' search-shell-compact' : ''}`}>
    <div className="search-pill">
      {segment('product', 'Product', custom ? 'Your own listing' : product.name, <PackageCheck size={17} />)}<span className="search-divider" />
      {segment('listing', 'Listing', custom && claimsText ? `${claimsText.split('\n').filter(Boolean).length} claims added` : 'Paste listing text', <ClipboardCheck size={17} />)}<span className="search-divider" />
      {segment('reviews', 'Reviews', custom && reviewsText ? `${reviewsText.split('\n').filter(Boolean).length} buyer reviews` : 'Add buyer reviews', <Star size={17} />)}
      <button className="search-submit" onClick={onRun} disabled={disabled} aria-label="Run Jholmeter"><Search size={18} /><span>{disabled ? 'Checking…' : 'Run Jholmeter'}</span></button>
    </div>
    {activeSegment && <div className={`search-popover popover-${activeSegment}`} role="dialog" aria-label={`${activeSegment} options`}><div className="popover-top"><strong>{activeSegment === 'product' ? 'Choose a sample product' : activeSegment === 'listing' ? 'Paste listing claims' : 'Paste buyer reviews'}</strong><button onClick={() => setActiveSegment(null)} aria-label="Close"><X size={15} /></button></div>{activeSegment === 'product' ? <div className="popover-products">{products.map((item) => <button key={item.id} onClick={() => onChooseProduct(item.id)}><span className="popover-product-mark">{item.initial}</span><span><strong>{item.name}</strong><small>{item.category}</small></span><ChevronRight size={15} /></button>)}<button onClick={onSelectCustom}><span className="popover-product-mark add-mark">＋</span><span><strong>Paste your own</strong><small>Bring claims and reviews</small></span><ChevronRight size={15} /></button></div> : <><label className="popover-field-title" htmlFor={`search-${activeSegment}`}>{activeSegment === 'listing' ? 'One product claim per line' : 'One buyer review per line'}</label><textarea id={`search-${activeSegment}`} value={activeSegment === 'listing' ? claimsText : reviewsText} onChange={(event) => { onSelectCustom(); setActiveSegment(activeSegment); if (activeSegment === 'listing') setClaimsText(event.target.value); else setReviewsText(event.target.value) }} placeholder={activeSegment === 'listing' ? '30-hour battery life\nTrue to size\n100% pure cotton' : 'Battery 12-13 ghante hi chala...\nSize thoda chhota laga...'} rows={4} /><span className="popover-hint">{activeSegment === 'listing' ? 'Claims should match how they appear on the product page.' : 'English, Hindi, and Hinglish all work.'}</span><button className="popover-done" onClick={() => setActiveSegment(null)}>Done <Check size={14} /></button></>}</div>}
  </div>
}

function ProductCard({ product, selected, saved, scoreOverride, onChoose, onSave }: { product: Product; selected: boolean; saved: boolean; scoreOverride?: number; onChoose: () => void; onSave: () => void }) {
  const gallery = productGallery[product.id]
  const photos = [gallery.cover, ...gallery.photos]
  const [photoIndex, setPhotoIndex] = useState(0)
  const score = scoreOverride ?? fallbackAudit(product.claims, product.reviews).score
  return <article className={`photo-card${selected ? ' card-selected' : ''}`} data-product={product.id}><button className="photo-card-open" onClick={onChoose} aria-label={`Select ${product.name}`}><div className="photo-card-image"><img src={photos[photoIndex]} alt={`${product.name}, photo ${photoIndex + 1}`} loading="lazy" /><span className="photo-card-score" data-risk={score < 30 ? 'safe' : score < 55 ? 'caution' : 'risk'}><Sparkles size={12} /> Jhol {score}</span><span className="photo-card-rating"><Star size={12} fill="currentColor" /> {gallery.rating}</span></div><div className="photo-card-copy"><div><strong>{product.name}</strong><span>{gallery.subtitle}</span></div><span className="photo-price">{product.price}</span></div></button><div className="photo-dots" role="group" aria-label={`${product.name} photos`}>{photos.map((_, index) => <button key={index} className={photoIndex === index ? 'dot-active' : ''} onClick={() => setPhotoIndex(index)} aria-label={`Show photo ${index + 1}`} aria-pressed={photoIndex === index} />)}</div><button className={`heart-button${saved ? ' heart-saved' : ''}`} aria-label={saved ? 'Unsave product' : 'Save product'} onClick={onSave}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button></article>
}

function ScanExperience({ claims, outcomes, step, onSkip, compact = false }: { claims: string[]; outcomes: boolean[]; step: number; onSkip: () => void; compact?: boolean }) {
  const reviews = ['“Size thoda chhota laga…”', '“Battery barely lasts 4 hours…”', '“Fabric is comfortable for daily wear…”']
  return <div className={`scan-experience${compact ? ' scan-compact' : ''}`} role="status" aria-live="polite"><div className="scan-copy"><div className="scan-orb"><ScanSearch size={20} /></div><div><strong>Reading between the lines</strong><span>Matching claims to buyer stories</span></div><button onClick={onSkip}>Skip <ArrowUpRight size={12} /></button></div><div className="scan-visual"><div className="scan-review-stream">{reviews.map((review, index) => <span key={review} style={{ animationDelay: `${index * .22}s` }}>{review}</span>)}</div><div className="scan-beam" /><div className="scan-claim-chips">{claims.slice(0, 4).map((claim, index) => <span key={`${claim}-${index}`} className={index < step ? (outcomes[index] ? 'chip-backed' : 'chip-found') : ''}><i>{index < step ? (outcomes[index] ? <Check size={10} /> : <X size={10} />) : <span />}</i>{claim}</span>)}</div></div></div>
}

function Gauge({ score, small = false }: { score: number; small?: boolean }) {
  const [displayScore, setDisplayScore] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const duration = 900
    let frame = 0
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 4)
      setDisplayScore(Math.round(score * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [score])
  const color = 'var(--verdict-color)'
  return <div className={`gauge-wrap${small ? ' gauge-small' : ''}`}><div className="gauge" style={{ '--gauge-angle': `${displayScore * 3.6}deg`, '--gauge-mid-angle': `${displayScore * 1.8}deg`, '--gauge-color': color } as React.CSSProperties}><span className="gauge-needle" aria-hidden="true" /><div className="gauge-inner"><strong>{displayScore}</strong><span>OF 100</span></div></div>{!small && <span className="gauge-caption">JHOL SCORE</span>}</div>
}

function ClaimRow({ item, index, scanning, stamped }: { item: ClaimResult; index: number; scanning: boolean; stamped: boolean }) {
  const Icon = /battery|hour/i.test(item.claim) ? Battery : /sound|bass|bluetooth|call/i.test(item.claim) ? Headphones : Shirt
  const status = item.backed < 45 ? 'found' : item.backed > 74 ? 'backed' : 'mixed'
  return <article className={`breakdown-row${scanning && stamped ? ' row-stamped' : ''}`} style={{ animationDelay: `${index * 70}ms` }}><div className={`claim-icon claim-${status}`}><Icon size={18} /></div><div className="breakdown-copy"><div className="breakdown-title"><strong>{item.claim}</strong><span className={`claim-stamp stamp-${status}`}>{status === 'found' ? 'Jhol found' : status === 'backed' ? 'Backed' : 'Mixed'}</span></div><p>{item.gap}</p><div className="claim-meter"><span className={`meter-fill meter-${status}`} style={{ width: `${item.backed}%` }} /></div></div><div className={`claim-percent percent-${status}`}><strong>{item.backed}%</strong><span>backed</span></div></article>
}

function highlightContradiction(text: string) {
  const phrase = /(ghante hi|chhota|too tight|tight around|fade(?:d)?|shrunk|disconnects?|randomly|not clear|not there|barely|synthetic|muddy|not studio quality|disappointed|shorter)/ig
  const parts = text.split(phrase)
  return parts.map((part, index) => /(?:ghante hi|chhota|too tight|tight around|fade(?:d)?|shrunk|disconnects?|randomly|not clear|not there|barely|synthetic|muddy|not studio quality|disappointed)/i.test(part) ? <mark key={`${part}-${index}`}>{part}</mark> : <span key={`${part}-${index}`}>{part}</span>)
}

function ReviewCard({ quote, claim, index }: { quote: string; claim: ClaimResult; index: number }) {
  const contradicts = negative.test(quote)
  return <article className="review-card"><div className="review-meta"><span className={`review-avatar review-avatar-${index % 4}`}>{String.fromCharCode(65 + index % 22)}</span><div><strong>Sample buyer {String(index + 1).padStart(2, '0')}</strong><span><span className="review-check"><Check size={9} /></span> Sample review <i>·</i> Recent</span></div><span className="review-stars" aria-label="5 out of 5 stars"><Star size={11} fill="currentColor" /><Star size={11} fill="currentColor" /><Star size={11} fill="currentColor" /><Star size={11} fill="currentColor" /><Star size={11} fill="currentColor" /></span></div><blockquote>{highlightContradiction(quote)}</blockquote><span className={`review-tag${contradicts ? ' review-tag-risk' : ''}`}>{contradicts ? `Contradicts: ${claim.claim}` : 'Buyer evidence'}</span></article>
}

function SellerView({ audit, improvedText, copied, onCopy, onCopyFix }: { audit: Audit; improvedText: string; copied: boolean; onCopy: () => void; onCopyFix: (text: string) => void }) {
  const fixes = audit.fixes.length ? audit.fixes : audit.claims.filter((item) => item.contradicts > 0).map((item) => ({ line: item.claim, problem: item.gap, rewrite: honestRewrite(item.claim) }))
  const allGood = audit.claims.filter((item) => item.supports > 0 && item.contradicts === 0)
  const renderFix = (fix: (typeof fixes)[number], index: number) => <article className="seller-fix" key={`${fix.line}-${index}`}><div className="fix-meta"><span className="fix-rank">0{index + 1}</span><span className={`priority-tag ${index === 0 ? 'priority-high' : 'priority-medium'}`}>{index === 0 ? 'HIGH IMPACT' : 'WORTH A LOOK'}</span><button onClick={() => onCopyFix(fix.rewrite)} aria-label={`Copy rewrite for ${fix.line}`}><ClipboardCheck size={14} /> Copy</button></div><div className="before-after"><div className="before-line"><span>THE ORIGINAL</span><del>{fix.line}</del></div><div className="after-line"><span>AN HONESTER VERSION</span><p>{fix.rewrite}</p></div></div><p className="fix-problem-detail">{fix.problem}</p></article>
  return <section className="seller-dashboard"><div className="seller-summary"><div><span className="eyebrow-label">SELLER WORKSPACE</span><h3>Make the listing match.</h3><p>Turn buyer feedback into a promise you can stand behind.</p></div><div className="seller-stat"><span>CLAIMS AT RISK</span><strong>{fixes.length}<small> / {audit.claims.length}</small></strong></div><div className="seller-stat"><span>EST. RETURNS AVOIDED</span><strong>{Math.max(1, fixes.length * 3)}<small> per 100 orders</small></strong><i>Illustrative estimate, not a forecast</i></div><button className="seller-copy-main" onClick={onCopy}>{copied ? <Check size={16} /> : <ClipboardCheck size={16} />}{copied ? 'Copied listing' : 'Copy improved listing'}</button></div><div className="seller-board"><section className="seller-column fix-now"><div className="seller-column-head"><span>01</span><h4>Fix now</h4><b>{Math.min(fixes.length, 1)}</b></div>{fixes.length ? renderFix(fixes[0], 0) : <div className="no-fixes"><Check size={18} /> No clear contradictions found. Your claims look good.</div>}</section><section className="seller-column fix-soon"><div className="seller-column-head"><span>02</span><h4>Fix soon</h4><b>{Math.max(0, fixes.length - 1)}</b></div>{fixes.slice(1).length ? fixes.slice(1).map((fix, index) => renderFix(fix, index + 1)) : <div className="lane-empty">No lower-priority fixes right now.</div>}</section><section className="seller-column all-good"><div className="seller-column-head"><span>03</span><h4>All good</h4><b>{allGood.length}</b></div>{allGood.length ? allGood.map((item, index) => <article className="good-claim" key={`${item.claim}-${index}`}><span><Check size={14} /></span><div><strong>{item.claim}</strong><small>{item.gap}</small></div></article>) : <div className="lane-empty">No claims with clear buyer backing yet.</div>}</section></div><aside className="improved-card"><div className="improved-head"><span className="eyebrow-label">COPY-READY</span><span className="ready-pill"><i /> READY TO USE</span></div><h4>Improved listing</h4><p className="improved-sub">Honest copy that sets the right expectations.</p><div className="copy-box">{improvedText || 'No changes needed — your listing is looking honest.'}</div><button className="copy-button" onClick={onCopy}>{copied ? <><Check size={15} /> Copied to clipboard</> : <>Copy improved listing <ArrowUpRight size={15} /></>}</button><div className="seller-note"><Sparkles size={14} /> Clear claims build trust that lasts.</div></aside></section>
}
