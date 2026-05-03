const OpenAI = require('openai');
const axios = require('axios');

const hasOpenAIKey =
  !!process.env.OPENAI_API_KEY &&
  process.env.OPENAI_API_KEY !== 'sk-...' &&
  process.env.OPENAI_API_KEY.startsWith('sk-');

const openai = hasOpenAIKey ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const truncate = (text, maxChars = 12000) =>
  text.length > maxChars ? `${text.slice(0, maxChars)}\n[...truncated]` : text;

const summariseDocument = async (text, language = 'en') => {
  if (!openai) return fallbackSummary(text);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a professional document analyst. Summarise the following document clearly and concisely in 3-5 sentences. Respond in language code: ${language}.`,
        },
        { role: 'user', content: truncate(text) },
      ],
      max_tokens: 300,
      temperature: 0.3,
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error('OpenAI summary error:', error.message);
    return fallbackSummary(text);
  }
};

const analyseSentiment = async (text) => {
  if (!openai) return fallbackSentiment(text);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Analyse the sentiment of this document. Respond ONLY with valid JSON in this exact format:
{"overall":"positive"|"negative"|"neutral","positive":number,"negative":number,"neutral":number}
Where positive+negative+neutral = 100. No markdown, no explanation.`,
        },
        { role: 'user', content: truncate(text, 6000) },
      ],
      max_tokens: 80,
      temperature: 0.1,
    });

    const raw = response.choices[0].message.content.trim();
    return normalizeSentiment(JSON.parse(raw));
  } catch (error) {
    console.error('OpenAI sentiment error:', error.message);
    return fallbackSentiment(text);
  }
};

const extractKeywords = async (text) => {
  if (!openai) return fallbackKeywords(text);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'Extract the 8 most important keywords or key phrases from the document. Respond ONLY with a JSON array of strings. No markdown.',
        },
        { role: 'user', content: truncate(text, 8000) },
      ],
      max_tokens: 150,
      temperature: 0.2,
    });

    const parsed = JSON.parse(response.choices[0].message.content.trim());
    return Array.isArray(parsed) && parsed.length > 0 ? parsed.slice(0, 8) : fallbackKeywords(text);
  } catch (error) {
    console.error('OpenAI keyword error:', error.message);
    return fallbackKeywords(text);
  }
};

const translateText = async (text, language = 'en') => {
  if (!text) return '';
  if (!language || language === 'en') return text;
  const targetLanguage = resolveLanguageName(language);

  if (process.env.LIBRETRANSLATE_URL) {
    try {
      const response = await axios.post(
        `${process.env.LIBRETRANSLATE_URL.replace(/\/$/, '')}/translate`,
        {
          q: truncate(text, 5000),
          source: 'auto',
          target: language,
          format: 'text',
          api_key: process.env.LIBRETRANSLATE_API_KEY || undefined,
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000,
        }
      );

      if (response.data?.translatedText?.trim()) {
        return response.data.translatedText.trim();
      }
    } catch (error) {
      console.error('LibreTranslate translation error:', error.message);
    }
  }

  if (!openai) return `${text}\n\n[Translation to ${targetLanguage} is unavailable. Showing original text.]`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a professional translator. Translate the user's text into ${targetLanguage}. Preserve meaning, formatting, and tone. Return only the translated text in ${targetLanguage}, with no explanation and no bilingual output.`,
        },
        { role: 'user', content: truncate(text, 5000) },
      ],
      max_tokens: 500,
      temperature: 0.2,
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error('OpenAI translation error:', error.message);
    return `${text}\n\n[Translation to ${targetLanguage} is unavailable. Showing original text.]`;
  }
};

const answerQuestion = async (documentText, question) => {
  if (!openai) return fallbackAnswer(documentText, question);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            "You are a helpful document assistant. Answer the user's question based ONLY on the provided document. If the answer is not in the document, say so clearly.",
        },
        {
          role: 'user',
          content: `DOCUMENT:\n${truncate(documentText)}\n\nQUESTION: ${question}`,
        },
      ],
      max_tokens: 400,
      temperature: 0.3,
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error('OpenAI Q&A error:', error.message);
    return fallbackAnswer(documentText, question);
  }
};

const generateBatchInsights = async (files, analysisType = 'summarization') => {
  const normalizedFiles = Array.isArray(files) ? files.filter(Boolean) : [];
  if (normalizedFiles.length === 0) {
    return fallbackBatchInsights([], analysisType);
  }

  if (!openai) {
    return fallbackBatchInsights(normalizedFiles, analysisType);
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are a batch document analyst. Review the provided file-level summaries, sentiments, and keywords, then return ONLY valid JSON in this exact format: {"summary":"string","commonThemes":["string"],"highlights":["string"],"recommendations":["string"],"dominantSentiment":"positive|negative|neutral"}. Keep the output concise and practical. Emphasize the selected batch focus when relevant.',
        },
        {
          role: 'user',
          content: `Batch focus: ${analysisType}\n\nFILES:\n${truncate(JSON.stringify(normalizedFiles, null, 2), 12000)}`,
        },
      ],
      max_tokens: 500,
      temperature: 0.25,
    });

    const parsed = JSON.parse(response.choices[0].message.content.trim());
    return normalizeBatchInsights(parsed, normalizedFiles, analysisType);
  } catch (error) {
    console.error('OpenAI batch insights error:', error.message);
    return fallbackBatchInsights(normalizedFiles, analysisType);
  }
};

/**
 * Compare two documents and return structured JSON comparison insights.
 * @param {string} textA
 * @param {string} textB
 * @param {string} nameA
 * @param {string} nameB
 * @returns {Promise<{summaryDiff: string, similarityScore: number, keyInsights: string[]}>}
 */
const compareDocuments = async (textA, textB, nameA = 'Document A', nameB = 'Document B') => {
  if (!openai) return fallbackCompare(textA, textB);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are a precise document comparison assistant. Compare two documents and return ONLY valid JSON with this exact schema: {"summaryDiff":"string","similarityScore":number,"keyInsights":["string","string","string","string","string"]}. similarityScore must be an integer between 0 and 100. Do not include markdown or explanations.',
        },
        {
          role: 'user',
          content: `${nameA}:\n${truncate(textA)}\n\n${nameB}:\n${truncate(textB)}`,
        },
      ],
      max_tokens: 600,
      temperature: 0.3,
    });

    const raw = response.choices[0].message.content.trim();
    const cleaned = stripMarkdownFences(raw);
    const parsed = JSON.parse(cleaned);
    return normalizeComparison(parsed, textA, textB);
  } catch (error) {
    console.error('OpenAI compare error:', error.message);
    return fallbackCompare(textA, textB);
  }
};

const readabilityScore = (text) => {
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const words = text.trim().split(/\s+/).filter(Boolean);
  const syllables = words.reduce((acc, word) => acc + countSyllables(word), 0);

  if (sentences.length === 0 || words.length === 0) return null;

  const avgWordsPerSentence = words.length / sentences.length;
  const avgSyllablesPerWord = syllables / words.length;
  const fk = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;
  return Math.round(fk * 10) / 10;
};

const countSyllables = (word) => {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!cleaned) return 0;
  const matches = cleaned.match(/[aeiouy]+/g);
  return matches ? matches.length : 1;
};

function fallbackSummary(text) {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  if (sentences.length === 0) return 'No summary could be generated for this document.';

  const ranked = sentences
    .map((sentence) => ({
      sentence,
      score: sentence.length + keywordBoost(sentence),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(3, sentences.length))
    .sort((a, b) => sentences.indexOf(a.sentence) - sentences.indexOf(b.sentence))
    .map((item) => item.sentence);

  return ranked.join(' ');
}

function fallbackSentiment(text) {
  const lower = text.toLowerCase();
  const positiveWords = [
    'growth',
    'improved',
    'strong',
    'gain',
    'positive',
    'confident',
    'success',
    'record',
    'momentum',
    'high',
  ];
  const negativeWords = [
    'decline',
    'risk',
    'negative',
    'pressure',
    'loss',
    'weak',
    'drop',
    'concern',
    'headwind',
    'fluctuation',
  ];

  const positiveHits = positiveWords.reduce((count, word) => count + countMatches(lower, word), 0);
  const negativeHits = negativeWords.reduce((count, word) => count + countMatches(lower, word), 0);
  const totalHits = positiveHits + negativeHits;

  if (totalHits === 0) {
    return { overall: 'neutral', positive: 30, negative: 20, neutral: 50 };
  }

  const positive = Math.round((positiveHits / totalHits) * 70) + 15;
  const negative = Math.round((negativeHits / totalHits) * 50) + 10;
  const neutral = Math.max(0, 100 - positive - negative);
  const overall = positive > negative + 10 ? 'positive' : negative > positive + 10 ? 'negative' : 'neutral';

  return normalizeSentiment({ overall, positive, negative, neutral });
}

function fallbackKeywords(text) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));

  const counts = new Map();
  for (let i = 0; i < words.length; i += 1) {
    const unigram = words[i];
    counts.set(unigram, (counts.get(unigram) || 0) + 1);

    if (i < words.length - 1) {
      const bigram = `${words[i]} ${words[i + 1]}`;
      if (!STOP_WORDS.has(words[i + 1])) {
        counts.set(bigram, (counts.get(bigram) || 0) + 2);
      }
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([phrase]) => phrase)
    .filter(uniquePhraseFilter)
    .slice(0, 8)
    .map(toDisplayPhrase);
}

function fallbackAnswer(text, question) {
  const normalizedQuestion = question.toLowerCase();
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const queryTerms = normalizedQuestion
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term));

  if (queryTerms.length === 0) {
    return fallbackSummary(text);
  }

  const best = sentences
    .map((sentence) => ({
      sentence,
      score: queryTerms.reduce((score, term) => score + countMatches(sentence.toLowerCase(), term), 0),
    }))
    .sort((a, b) => b.score - a.score)[0];

  if (!best || best.score === 0) {
    return "I couldn't find a direct answer to that in the document.";
  }

  return best.sentence;
}

function fallbackBatchInsights(files, analysisType = 'summarization') {
  const summaries = files
    .map((file) => String(file.summary || '').trim())
    .filter(Boolean);
  const keywordCounts = new Map();
  const sentiments = { positive: 0, negative: 0, neutral: 0 };

  files.forEach((file) => {
    (file.keywords || []).forEach((keyword) => {
      const key = String(keyword || '').trim().toLowerCase();
      if (!key || STOP_WORDS.has(key)) return;
      keywordCounts.set(key, (keywordCounts.get(key) || 0) + 1);
    });

    if (file.sentiment) {
      sentiments.positive += Number(file.sentiment.positive || 0);
      sentiments.negative += Number(file.sentiment.negative || 0);
      sentiments.neutral += Number(file.sentiment.neutral || 0);
    }
  });

  const commonThemes = [...keywordCounts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([keyword]) => toDisplayPhrase(keyword))
    .slice(0, 5);

  const dominantSentiment = (() => {
    const total = sentiments.positive + sentiments.negative + sentiments.neutral;
    if (total <= 0) return 'neutral';
    if (sentiments.positive >= sentiments.negative && sentiments.positive >= sentiments.neutral) return 'positive';
    if (sentiments.negative >= sentiments.positive && sentiments.negative >= sentiments.neutral) return 'negative';
    return 'neutral';
  })();

  const fileCount = files.length;
  const focusLabel =
    analysisType === 'sentiment'
      ? 'sentiment'
      : analysisType === 'keywords'
        ? 'keyword patterns'
        : 'document themes';

  return normalizeBatchInsights(
    {
      summary:
        fileCount === 0
          ? 'No batch results were available.'
          : `Processed ${fileCount} file${fileCount === 1 ? '' : 's'} and identified shared ${focusLabel}.`,
      commonThemes,
      highlights: summaries.slice(0, 3),
      recommendations:
        commonThemes.length > 0
          ? [
              `Review the recurring themes around ${commonThemes.slice(0, 3).join(', ')}.`,
              'Use the per-file results to compare how each document differs from the batch trend.',
            ]
          : ['Review the individual file analyses for more detail.'],
      dominantSentiment,
    },
    files,
    analysisType
  );
}

/**
 * Fallback compare implementation based on keyword overlap.
 * @param {string} textA
 * @param {string} textB
 * @returns {{summaryDiff: string, similarityScore: number, keyInsights: string[]}}
 */
function fallbackCompare(textA, textB) {
  const tokensA = tokenizeForComparison(textA);
  const tokensB = tokenizeForComparison(textB);

  const wordsA = textA.trim().split(/\s+/).filter(Boolean).length;
  const wordsB = textB.trim().split(/\s+/).filter(Boolean).length;

  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const union = new Set([...setA, ...setB]);
  const intersectionSize = [...setA].filter((token) => setB.has(token)).length;
  const similarityScore = union.size ? Math.round((intersectionSize / union.size) * 100) : 0;

  const uniqueA = rankUniqueTerms(tokensA, setB).slice(0, 3);
  const uniqueB = rankUniqueTerms(tokensB, setA).slice(0, 2);
  const keyInsights = [
    ...uniqueA.map((term) => `Unique to A: ${toDisplayPhrase(term)}`),
    ...uniqueB.map((term) => `Unique to B: ${toDisplayPhrase(term)}`),
  ];

  return normalizeComparison(
    {
      summaryDiff: `Document A has ${wordsA} words; Document B has ${wordsB} words. Similarity score: ${similarityScore}%.`,
      similarityScore,
      keyInsights,
    },
    textA,
    textB
  );
}

function normalizeBatchInsights(insights, files, analysisType = 'summarization') {
  const commonThemes = Array.isArray(insights?.commonThemes) ? insights.commonThemes.filter(Boolean).slice(0, 5) : [];
  const highlights = Array.isArray(insights?.highlights) ? insights.highlights.filter(Boolean).slice(0, 5) : [];
  const recommendations = Array.isArray(insights?.recommendations) ? insights.recommendations.filter(Boolean).slice(0, 5) : [];

  return {
    summary: String(insights?.summary || '').trim() || `Processed ${files.length} file${files.length === 1 ? '' : 's'} using ${analysisType} focus.`,
    commonThemes,
    highlights,
    recommendations,
    dominantSentiment: ['positive', 'negative', 'neutral'].includes(insights?.dominantSentiment)
      ? insights.dominantSentiment
      : inferDominantSentiment(files),
  };
}

function normalizeComparison(payload, textA, textB) {
  const fallback = fallbackCompareBase(textA, textB);
  const rawScore = Number(payload?.similarityScore);
  const normalizedScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : fallback.similarityScore;
  const insights = Array.isArray(payload?.keyInsights)
    ? payload.keyInsights.map((item) => String(item || '').trim()).filter(Boolean).slice(0, 5)
    : fallback.keyInsights;

  return {
    summaryDiff: String(payload?.summaryDiff || '').trim() || fallback.summaryDiff,
    similarityScore: normalizedScore,
    keyInsights: insights.length > 0 ? insights : fallback.keyInsights,
  };
}

function fallbackCompareBase(textA, textB) {
  const wordsA = textA.trim().split(/\s+/).filter(Boolean).length;
  const wordsB = textB.trim().split(/\s+/).filter(Boolean).length;
  const tokensA = tokenizeForComparison(textA);
  const tokensB = tokenizeForComparison(textB);
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const union = new Set([...setA, ...setB]);
  const intersectionSize = [...setA].filter((token) => setB.has(token)).length;
  const similarityScore = union.size ? Math.round((intersectionSize / union.size) * 100) : 0;

  const uniqueA = rankUniqueTerms(tokensA, setB).slice(0, 3);
  const uniqueB = rankUniqueTerms(tokensB, setA).slice(0, 2);

  return {
    summaryDiff: `Document A has ${wordsA} words; Document B has ${wordsB} words. Similarity score: ${similarityScore}%.`,
    similarityScore,
    keyInsights: [
      ...uniqueA.map((term) => `Unique to A: ${toDisplayPhrase(term)}`),
      ...uniqueB.map((term) => `Unique to B: ${toDisplayPhrase(term)}`),
    ],
  };
}

function tokenizeForComparison(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));
}

function rankUniqueTerms(tokens, oppositeSet) {
  const counts = new Map();
  tokens.forEach((token) => {
    if (oppositeSet.has(token)) return;
    counts.set(token, (counts.get(token) || 0) + 1);
  });
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([token]) => token);
}

function inferDominantSentiment(files) {
  const totals = files.reduce(
    (acc, file) => {
      const sentiment = file.sentiment || {};
      acc.positive += Number(sentiment.positive || 0);
      acc.negative += Number(sentiment.negative || 0);
      acc.neutral += Number(sentiment.neutral || 0);
      return acc;
    },
    { positive: 0, negative: 0, neutral: 0 }
  );

  if (totals.positive >= totals.negative && totals.positive >= totals.neutral) return 'positive';
  if (totals.negative >= totals.positive && totals.negative >= totals.neutral) return 'negative';
  return 'neutral';
}

function keywordBoost(sentence) {
  const lower = sentence.toLowerCase();
  const focusWords = ['revenue', 'growth', 'summary', 'result', 'conclusion', 'key', 'risk', 'market'];
  return focusWords.reduce((score, word) => score + countMatches(lower, word) * 20, 0);
}

function countMatches(text, word) {
  const matches = text.match(new RegExp(`\\b${escapeRegex(word)}\\b`, 'g'));
  return matches ? matches.length : 0;
}

function normalizeSentiment(sentiment) {
  let positive = Number(sentiment.positive) || 0;
  let negative = Number(sentiment.negative) || 0;
  let neutral = Number(sentiment.neutral) || 0;

  const total = positive + negative + neutral;
  if (total <= 0) return { overall: 'neutral', positive: 33, negative: 33, neutral: 34 };

  positive = Math.round((positive / total) * 100);
  negative = Math.round((negative / total) * 100);
  neutral = Math.max(0, 100 - positive - negative);

  return {
    overall: sentiment.overall || (positive > negative ? 'positive' : negative > positive ? 'negative' : 'neutral'),
    positive,
    negative,
    neutral,
  };
}

function uniquePhraseFilter(phrase, index, arr) {
  return arr.findIndex((candidate) => candidate.includes(phrase) || phrase.includes(candidate)) === index;
}

function toDisplayPhrase(phrase) {
  return phrase
    .split(' ')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ');
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripMarkdownFences(value) {
  return String(value || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

function resolveLanguageName(language) {
  const map = {
    ar: 'Arabic',
    de: 'German',
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    hi: 'Hindi',
    it: 'Italian',
    ja: 'Japanese',
    ko: 'Korean',
    pt: 'Portuguese',
    ru: 'Russian',
    zh: 'Chinese',
  };

  return map[language] || language;
}

const STOP_WORDS = new Set([
  'about',
  'after',
  'again',
  'against',
  'between',
  'before',
  'being',
  'below',
  'could',
  'document',
  'during',
  'each',
  'from',
  'have',
  'having',
  'into',
  'more',
  'most',
  'over',
  'same',
  'should',
  'some',
  'such',
  'than',
  'that',
  'their',
  'there',
  'these',
  'they',
  'this',
  'through',
  'under',
  'very',
  'what',
  'when',
  'where',
  'which',
  'while',
  'with',
  'would',
  'your',
  'were',
  'been',
  'will',
  'also',
  'into',
  'onto',
  'across',
  'because',
  'them',
  'then',
  'than',
]);

module.exports = {
  summariseDocument,
  analyseSentiment,
  extractKeywords,
  translateText,
  answerQuestion,
  generateBatchInsights,
  compareDocuments,
  readabilityScore,
};
