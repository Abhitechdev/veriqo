exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { skill } = JSON.parse(event.body);

    if (!skill) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Skill is required' }) };
    }

    const prompt = `Generate exactly 10 multiple-choice questions to assess proficiency in "${skill}". 
Mix difficulties: 3 easy, 4 medium, 3 hard.
Return ONLY valid JSON array, no markdown, no explanation:
[
  {
    "q": "Question text here",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answer": 0,
    "difficulty": "easy"
  }
]
Rules:
- answer is the index (0-3) of the correct option
- Questions must be specific and technical, not vague
- Options must be plausible, not obviously wrong
- No repeated questions`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Anthropic error:', data);
      return { statusCode: 500, body: JSON.stringify({ error: 'AI generation failed' }) };
    }

    const text = data.content.map(i => i.text || '').join('');
    const clean = text.replace(/```json|```/g, '').trim();
    const questions = JSON.parse(clean);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions })
    };

  } catch (err) {
    console.error('Function error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
