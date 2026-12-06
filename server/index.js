require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

const _GEMINI_KEY_RAW = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || null;
// sanitize possible surrounding quotes from .env (e.g. "KEY")
const GEMINI_KEY = _GEMINI_KEY_RAW ? String(_GEMINI_KEY_RAW).replace(/^\s*"|"\s*$|^\s*'|'\s*$/g, '') : null;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

function isGeminiConfigured() {
  if (!GEMINI_KEY) return false;
  // treat common placeholder values as not configured
  if (GEMINI_KEY.includes('your_') || GEMINI_KEY === 'changeme' || GEMINI_KEY.length < 10) return false;
  return true;
}

function buildPrompt(topic, level) {
  return `Explain ${topic} in simple terms for a ${level} student.\nThen create 5 multiple-choice questions.\nEach question must have:\n\n* 4 options\n* 1 correct answer\n* short explanation\n\nReturn the response as JSON with this shape:\n{\n  "lesson": "text explanation",\n  "quiz": [\n    {\n      "question": "string",\n      "options": ["A","B","C","D"],\n      "answer": "correct option",\n      "explanation": "why correct"\n    }\n  ]\n}\n\nProvide JSON only.`;
}



async function callGemini(prompt, retries = 3) {
  const model = GEMINI_MODEL;

  const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${GEMINI_KEY}`;

  const body = {
    contents: [
      {
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1200
    }
  };

  try {
    console.log('Gemini request URL:', url);

    const resp = await axios.post(url, body, {
      headers: { 'Content-Type': 'application/json' }
    });

    return resp.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  } catch (err) {
    if (retries > 0 && err.response?.status === 503) {
      console.log('Retrying Gemini...', retries);
      await new Promise(r => setTimeout(r, 2000));
      return callGemini(prompt, retries - 1);
    }
    throw err;
  }
}

function fallbackGenerate(topic, level) {
  // Simple deterministic fallback. Includes a demo for Photosynthesis.
  if (topic.toLowerCase().includes('photosynthesis')) {
    return {
      lesson: "Photosynthesis is the process plants use to turn sunlight, water, and carbon dioxide into food (sugars) and oxygen. It's how plants make energy to grow. Chlorophyll in the leaves absorbs light, which powers a set of chemical reactions.",
      quiz: [
        {
          question: "What do plants primarily use to capture light for photosynthesis?",
          options: ["Chlorophyll", "Mitochondria", "Cell wall", "Ribosomes"],
          answer: "Chlorophyll",
          explanation: "Chlorophyll is the pigment in leaves that absorbs sunlight for photosynthesis."
        },
        {
          question: "Which gas is taken in by plants for photosynthesis?",
          options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"],
          answer: "Carbon dioxide",
          explanation: "Plants use carbon dioxide from the air as a carbon source to make sugars."
        },
        {
          question: "What is released as a byproduct of photosynthesis?",
          options: ["Carbon dioxide", "Oxygen", "Glucose", "Nitrogen"],
          answer: "Oxygen",
          explanation: "Oxygen is produced when water is split during the light reactions."
        },
        {
          question: "Where in the plant cell does photosynthesis mainly occur?",
          options: ["Mitochondria", "Chloroplasts", "Nucleus", "Golgi apparatus"],
          answer: "Chloroplasts",
          explanation: "Chloroplasts contain chlorophyll and host the photosynthesis reactions."
        },
        {
          question: "Which of these is a direct product of photosynthesis that plants use for energy?",
          options: ["DNA", "Protein", "Glucose", "Fat"],
          answer: "Glucose",
          explanation: "Glucose is a sugar produced by photosynthesis and used as an energy source."
        }
      ]
    };
  }

  // Generic fallback structure
  const lesson = `${topic} is a topic explained simply for a ${level} learner. (This is a demo fallback when no AI key is configured.)`;
  const quiz = [];
  for (let i = 1; i <= 5; i++) {
    quiz.push({
      question: `${topic} question ${i}`,
      options: ['A', 'B', 'C', 'D'],
      answer: 'A',
      explanation: `Because A is the simplest placeholder answer for question ${i}.`
    });
  }
  return { lesson, quiz };
}

app.post('/generate', async (req, res) => {
  try {
    const { topic = '', level = 'Beginner' } = req.body || {};
    if (!topic) return res.status(400).json({ error: 'topic is required' });

    const prompt = buildPrompt(topic, level);
    // Prefer Gemini if configured
    if (isGeminiConfigured()) {
      try {
        const aiText = await callGemini(prompt);
        try {
          const jsonStart = aiText.indexOf('{');
          const json = JSON.parse(aiText.slice(jsonStart));
          return res.json(json);
        } catch (err) {
          return res.json({ lesson: aiText, quiz: [] });
        }
      } catch (err) {
        console.error('Gemini failed — falling back to local generator', err.message || err);
        const fallback = fallbackGenerate(topic, level);
        return res.json(fallback);
      }
    }

    // No Gemini key: use deterministic fallback
    const fallback = fallbackGenerate(topic, level);
    return res.json(fallback);
  } catch (err) {
    console.error(err.message || err);
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 4000;
app.get('/', (req, res) => res.send('AI Edu server'));
app.get('/health', (req, res) => res.json({ status: 'ok', gemini: isGeminiConfigured(), model: GEMINI_MODEL }));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log('Gemini configured:', isGeminiConfigured(), 'model:', GEMINI_MODEL);
});
