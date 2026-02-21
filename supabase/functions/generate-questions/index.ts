import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GenerateRequest {
  topic: string;
  count: number;
  language: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY');
    if (!GROQ_API_KEY) {
      console.error('GROQ_API_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'GROQ_API_KEY is not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { topic, count, language, difficulty = 'medium' }: GenerateRequest = await req.json();

    if (!topic || !count || !language) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: topic, count, language' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const clampedCount = Math.min(Math.max(1, count), 10);

    console.log(`Generating ${clampedCount} questions about "${topic}" in ${language}`);

    const difficultyDesc = {
      easy: "oddiy, boshlang'ich daraja",
      medium: "o'rtacha qiyinlikda",
      hard: "qiyin, ilg'or daraja"
    };

    const systemPrompt = `Sen test savollarini yaratuvchi AI yordamchisan.
Faqat JSON formatda javob ber, boshqa hech narsa yozma.
Har bir savol 4 ta variant (A, B, C, D) va bitta to'g'ri javob indeksiga (0-3) ega bo'lishi kerak.`;

    const userPrompt = `"${topic}" mavzusida ${clampedCount} ta test savoli yarat.
Til: ${language}
Qiyinlik: ${difficultyDesc[difficulty] || difficultyDesc.medium}

Quyidagi JSON formatda javob ber:
{
  "questions": [
    {
      "question_text": "Savol matni",
      "options": ["A varianti", "B varianti", "C varianti", "D varianti"],
      "correct_option": 0,
      "time_seconds": 30,
      "max_points": 100
    }
  ]
}

Muhim:
- Savollar aniq va tushunarli bo'lsin
- Variantlar mantiqiy bo'lsin
- correct_option 0 dan 3 gacha bo'lsin (0=A, 1=B, 2=C, 3=D)
- time_seconds 20 dan 60 gacha bo'lsin
- max_points 50 dan 200 gacha bo'lsin`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 4000,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq API error:', response.status, errorText);
      return new Response(
        JSON.stringify({ error: `AI xizmati xatosi: ${response.status}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error('Empty response from Groq');
      return new Response(
        JSON.stringify({ error: 'AI javob bermadi' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Groq response received, parsing JSON...');

    let questions;
    try {
      const parsed = JSON.parse(content);
      questions = parsed.questions || parsed;
      
      // Validate and clean questions
      if (!Array.isArray(questions)) {
        throw new Error('Questions is not an array');
      }

      questions = questions.map((q: any, index: number) => ({
        question_text: String(q.question_text || `Savol ${index + 1}`),
        options: Array.isArray(q.options) && q.options.length === 4 
          ? q.options.map(String)
          : ['A', 'B', 'C', 'D'],
        correct_option: typeof q.correct_option === 'number' && q.correct_option >= 0 && q.correct_option <= 3
          ? q.correct_option
          : 0,
        time_seconds: typeof q.time_seconds === 'number' && q.time_seconds >= 10 && q.time_seconds <= 120
          ? q.time_seconds
          : 30,
        max_points: typeof q.max_points === 'number' && q.max_points >= 10 && q.max_points <= 500
          ? q.max_points
          : 100
      }));

    } catch (parseError) {
      console.error('JSON parse error:', parseError, 'Content:', content);
      return new Response(
        JSON.stringify({ error: 'AI javobini o\'qishda xatolik' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Successfully generated ${questions.length} questions`);

    return new Response(
      JSON.stringify({ success: true, questions }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-questions:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Xatolik yuz berdi' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
