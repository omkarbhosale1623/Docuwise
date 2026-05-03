import React from 'react';
import SentimentBars from '../Analysis/SentimentBars';
import { truncate } from '../../utils/formatters';

export default function ComparisonResult({ comparison }) {
  if (!comparison?.results) return null;

  const { results, documentA, documentB } = comparison;
  const score = Number(results.similarityScore || 0);
  const scoreTone = score > 70 ? 'bg-green-50 text-green-700' : score >= 40 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700';

  return (
    <div className="space-y-4 mb-5">
      <div className="card p-5 flex items-center justify-between gap-3">
        <div className="min-w-0 text-[15px] font-semibold text-ink">
          <span>{truncate(documentA?.originalName || 'Document A', 25)}</span>
          <span className="text-accent mx-2">vs</span>
          <span>{truncate(documentB?.originalName || 'Document B', 25)}</span>
        </div>
        <span className={`badge ${scoreTone} text-[18px] px-4 py-2 font-semibold`}>{score}%</span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-[11px] text-muted mb-2">Words A vs Words B</p>
          <p className="text-[13px] font-semibold text-ink">{results.lengthDiff?.wordsA || 0} / {results.lengthDiff?.wordsB || 0}</p>
          <span className="badge bg-blue-50 text-blue-700 mt-2">{results.lengthDiff?.percentDiff || 0}% difference</span>
        </div>
        <div className="card p-4">
          <p className="text-[11px] text-muted mb-2">Readability (Flesch-Kincaid)</p>
          <p className="text-[13px] font-semibold text-ink">{results.readabilityA ?? '—'} / {results.readabilityB ?? '—'}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] text-muted mb-2">Category match</p>
          <p className={`text-[13px] font-semibold ${results.categoryMatch ? 'text-green-700' : 'text-red-700'}`}>
            {results.categoryMatch ? '✓ Same category' : '✗ Different categories'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="text-[12px] font-semibold mb-3">Document A sentiment</p>
          <SentimentBars sentiment={results.sentimentComparison?.docA || {}} />
        </div>
        <div className="card p-4">
          <p className="text-[12px] font-semibold mb-3">Document B sentiment</p>
          <SentimentBars sentiment={results.sentimentComparison?.docB || {}} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <KeywordColumn title="Shared keywords" items={results.keywordOverlap} chipClass="bg-teal-50 text-teal-700" />
        <KeywordColumn title="Unique to A" items={results.uniqueToA} chipClass="bg-blue-50 text-blue-700" />
        <KeywordColumn title="Unique to B" items={results.uniqueToB} chipClass="bg-purple-50 text-purple-700" />
      </div>

      <div className="card p-4">
        <p className="text-[13px] font-semibold text-ink mb-2">AI summary diff</p>
        <div className="bg-surface2 rounded-xl p-4">
          <p className="text-[13px] text-ink leading-6">{results.summaryDiff || 'No summary available.'}</p>
          {Array.isArray(results.keyInsights) && results.keyInsights.length > 0 && (
            <ol className="mt-3 space-y-1 text-[12px] text-muted list-decimal pl-4">
              {results.keyInsights.map((insight, index) => (
                <li key={`${insight}-${index}`}>{insight}</li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function KeywordColumn({ title, items, chipClass }) {
  return (
    <div className="card p-4">
      <p className="text-[12px] font-semibold mb-3">{title}</p>
      <div className="flex flex-wrap gap-2">
        {(items || []).length === 0 && <span className="text-[12px] text-muted">No keywords</span>}
        {(items || []).map((item) => (
          <span key={item} className={`badge ${chipClass}`}>{item}</span>
        ))}
      </div>
    </div>
  );
}
