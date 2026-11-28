import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const schema = `Return ONLY valid JSON with this exact shape: {"claims":[{"claim":"exact original claim","supports":0,"contradicts":0,"gap":"one concise sentence summarizing the mismatch or agreement","evidence":["short verbatim review quote"]}],"fixes":[{"line":"original listing claim","problem":"specific buyer-backed issue","rewrite":"honest replacement line"}],"summary":"one concise buyer-facing summary"}. Counts must count distinct relevant reviews, not clauses. Cite only verbatim provided review excerpts. Ignore reviews that do not mention a claim. Understand English, Hindi, and Hinglish. Do not invent facts, evidence, or fixes. Include a claims entry for every input claim. fixes should cover claims with at least one contradiction, ranked by contradictions. No markdown or surrounding text.`

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'AI unavailable; use offline analysis.' }, { status: 503 })

  try {
    const body = await request.json()
    const claims = Array.isArray(body.claims) ? body.claims.slice(0, 30) : []
    const reviews = Array.isArray(body.reviews) ? body.reviews.slice(0, 200) : []
    if (!claims.length || !reviews.length || claims.some((item: unknown) => typeof item !== 'string' || item.length > 1500) || reviews.some((item: unknown) => typeof item !== 'string' || item.length > 3000)) {
      return NextResponse.json({ error: 'Provide claims and reviews as lists of text.' }, { status: 400 })
    }
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 2400, system: schema, messages: [{ role: 'user', content: JSON.stringify({ claims, reviews }) }] }),
      signal: AbortSignal.timeout(25_000),
    })
    if (!anthropicResponse.ok) return NextResponse.json({ error: 'AI analysis unavailable.' }, { status: 502 })
    const responseBody = await anthropicResponse.json()
    const raw = responseBody.content?.find((part: { type: string }) => part.type === 'text')?.text
    if (typeof raw !== 'string') return NextResponse.json({ error: 'AI response was empty.' }, { status: 502 })
    const parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
    if (!Array.isArray(parsed.claims) || !Array.isArray(parsed.fixes) || typeof parsed.summary !== 'string') return NextResponse.json({ error: 'AI response did not match the expected format.' }, { status: 502 })
    return NextResponse.json(parsed, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Could not complete AI analysis.' }, { status: 502 })
  }
}
