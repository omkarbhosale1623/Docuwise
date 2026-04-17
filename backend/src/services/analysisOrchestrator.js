const Analysis = require('../models/Analysis');
const {
  summariseDocument,
  analyseSentiment,
  extractKeywords,
  translateText,
  readabilityScore,
} = require('./openaiService');
const { categoriseDocument, extractEntities } = require('./huggingfaceService');

/**
 * Run all AI analysis steps and save results to the Analysis document.
 * Called asynchronously after responding 202 to the client.
 */
const run = async (analysisId, text, mode, language) => {
  const startTime = Date.now();

  try {
    const updates = { status: 'completed' };

    // Run tasks in parallel where possible
    const tasks = [];

    if (mode === 'summarization' || mode === 'all') {
      tasks.push(
        summariseDocument(text, language).then(summary => { updates.summary = summary; })
      );
    }

    if (mode === 'sentiment' || mode === 'all') {
      tasks.push(
        analyseSentiment(text).then(sentiment => { updates.sentiment = sentiment; })
      );
    }

    if (mode === 'categorization' || mode === 'all') {
      tasks.push(
        categoriseDocument(text).then(categories => { updates.categories = categories; })
      );
    }

    if (mode === 'all') {
      tasks.push(
        extractKeywords(text).then(keywords => { updates.keywords = keywords; }),
        extractEntities(text).then(entities => { updates.entities = entities; })
      );

      // Readability is synchronous, no async needed
      const fk = readabilityScore(text);
      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
      updates.readability = { fleschKincaid: fk, wordCount };
    }

    if (language && language !== 'en') {
      tasks.push(
        translateText(text.slice(0, 2500), language).then(translation => { updates.translation = translation; })
      );
    }

    await Promise.allSettled(tasks);

    updates.processingTimeMs = Date.now() - startTime;

    await Analysis.findByIdAndUpdate(analysisId, updates);
    console.log(`✅ Analysis ${analysisId} completed in ${updates.processingTimeMs}ms`);
  } catch (err) {
    console.error(`❌ Analysis ${analysisId} failed:`, err.message);
    await Analysis.findByIdAndUpdate(analysisId, {
      status: 'failed',
      errorMessage: err.message,
    });
    throw err;
  }
};

module.exports = { run };
