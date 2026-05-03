const mongoose = require('mongoose');

const comparisonSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    documentA: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    documentB: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    mode: {
      type: String,
      enum: ['full', 'summary', 'sentiment', 'structure'],
      default: 'full',
    },
    results: {
      summaryDiff: { type: String, default: '' },
      sentimentComparison: {
        docA: {
          overall: { type: String, enum: ['positive', 'negative', 'neutral'], default: null },
          positive: { type: Number, default: 0 },
          negative: { type: Number, default: 0 },
          neutral: { type: Number, default: 0 },
        },
        docB: {
          overall: { type: String, enum: ['positive', 'negative', 'neutral'], default: null },
          positive: { type: Number, default: 0 },
          negative: { type: Number, default: 0 },
          neutral: { type: Number, default: 0 },
        },
      },
      keywordOverlap: [{ type: String }],
      uniqueToA: [{ type: String }],
      uniqueToB: [{ type: String }],
      categoryMatch: { type: Boolean, default: false },
      categoriesA: [{ type: String }],
      categoriesB: [{ type: String }],
      readabilityA: { type: Number, default: null },
      readabilityB: { type: Number, default: null },
      similarityScore: { type: Number, min: 0, max: 100, default: 0 },
      lengthDiff: {
        wordsA: { type: Number, default: 0 },
        wordsB: { type: Number, default: 0 },
        difference: { type: Number, default: 0 },
        percentDiff: { type: Number, default: 0 },
      },
    },
    processingTimeMs: { type: Number, default: null },
    errorMessage: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Comparison', comparisonSchema);
