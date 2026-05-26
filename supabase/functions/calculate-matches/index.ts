import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  const { user_id } = await req.json()

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  // Get the user's questionnaire responses
  const { data: userResponse } = await supabase
    .from('questionnaire_responses')
    .select('*')
    .eq('user_id', user_id)
    .single()

  if (!userResponse) {
    return new Response(JSON.stringify({ error: 'No questionnaire found' }), { status: 404 })
  }

  // Get all other users' responses
  const { data: allResponses } = await supabase
    .from('questionnaire_responses')
    .select('*')
    .neq('user_id', user_id)

  if (!allResponses) {
    return new Response(JSON.stringify({ error: 'No other users found' }), { status: 404 })
  }

  // Calculate cosine similarity scores
  const matches = allResponses.map((other) => {
    const score = calculateCompatibility(userResponse.responses, other.responses)
    return {
      user_id,
      matched_user_id: other.user_id,
      score: Math.round(score * 100),
      status: 'pending',
    }
  })

  // Sort by score and take top 10
  const topMatches = matches
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)

  // Save matches to database
  await supabase.from('matches').insert(topMatches)

  return new Response(JSON.stringify({ matches: topMatches }), { status: 200 })
})

function calculateCompatibility(responses1: Record<string, string>, responses2: Record<string, string>): number {
  const keys = Object.keys(responses1)
  let matches = 0

  for (const key of keys) {
    if (responses1[key] === responses2[key]) matches++
  }

  return matches / keys.length
}