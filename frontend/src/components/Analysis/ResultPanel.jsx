import React from 'react';
import {
  AlignLeft,
  Grid2x2,
  Smile,
  Tag,
  User,
  BookOpen,
  Download,
  Copy,
  Share2,
  Languages,
} from 'lucide-react';
import SentimentBars from './SentimentBars';
import EntityList from './EntityList';
import toast from 'react-hot-toast';

const LANGUAGE_LABELS = {
  en: 'English',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  hi: 'Hindi',
  zh: 'Chinese',
  ar: 'Arabic',
  pt: 'Portuguese',
};

export default function ResultPanel({ analysis, document }) {
  if (!analysis) return null;

  const copyText = async (text, message = 'Copied to clipboard!') => {
    if (!text?.trim()) {
      toast.error('Nothing to copy yet.');
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error('Could not copy to clipboard.');
    }
  };

  const shareResult = async () => {
    const shareData = {
      title: `${document?.originalName || 'Document'} analysis`,
      text: analysis.summary || 'DocuWise analysis result',
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        toast.success('Share sheet opened.');
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link copied!');
      }
    } catch {
      toast.error('Share action was cancelled or unavailable.');
    }
  };

  const downloadReport = () => {
    const reportHtml = buildPrintableReport(analysis, document);
    const printWindow = window.open('', '_blank', 'width=900,height=1000');

    if (!printWindow) {
      toast.error('Pop-up blocked. Please allow pop-ups to export the report.');
      return;
    }

    printWindow.document.open();
    printWindow.document.write(reportHtml);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);

    toast.success('Print dialog opened. Choose "Save as PDF" to download.');
  };

  return (
    <div className="flex flex-col gap-5">
      <h3 className="text-[15px] font-semibold">Analysis results</h3>

      <ResultBlock icon={<AlignLeft size={14} className="text-amber-500" />} title="Summary">
        {analysis.summary ? (
          <p className="text-[13px] leading-7 text-ink">{analysis.summary}</p>
        ) : (
          <EmptyState text="Summary is not available for this analysis yet." />
        )}
      </ResultBlock>

      <ResultBlock icon={<Smile size={14} className="text-rose-500" />} title="Sentiment">
        {analysis.sentiment?.overall ? (
          <>
            <SentimentBars sentiment={analysis.sentiment} />
            <p className="text-[12px] text-muted mt-3">
              Overall:{' '}
              <strong className={sentimentToneClass(analysis.sentiment.overall)}>
                {sentenceCase(analysis.sentiment.overall)}
              </strong>
            </p>
          </>
        ) : (
          <EmptyState text="Sentiment scores are not available for this analysis yet." />
        )}
      </ResultBlock>

      <ResultBlock icon={<Grid2x2 size={14} className="text-emerald-500" />} title="Categories">
        {analysis.categories?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {analysis.categories.map((cat) => (
              <span key={cat} className="badge bg-surface2 text-ink text-[12px] px-3 py-1.5">
                {cat}
              </span>
            ))}
          </div>
        ) : (
          <EmptyState text="No categories were returned for this analysis." />
        )}
      </ResultBlock>

      <ResultBlock icon={<User size={14} className="text-violet-500" />} title="Key entities">
        {analysis.entities?.length > 0 ? (
          <EntityList entities={analysis.entities} />
        ) : (
          <EmptyState text="No key entities were found for this analysis." />
        )}
      </ResultBlock>

      <ResultBlock icon={<Tag size={14} className="text-accent" />} title="Top keywords">
        {analysis.keywords?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {analysis.keywords.map((kw) => (
              <span key={kw} className="badge bg-surface2 text-ink text-[12px] px-3 py-1.5">
                {kw}
              </span>
            ))}
          </div>
        ) : (
          <EmptyState text="Top keywords are not available for this analysis yet." />
        )}
      </ResultBlock>

      {analysis.translation && analysis.language && analysis.language !== 'en' && (
        <ResultBlock icon={<Languages size={14} className="text-indigo-500" />} title="Translation">
          <p className="text-[12px] text-muted mb-3">
            Output language: <strong className="text-ink">{LANGUAGE_LABELS[analysis.language] || analysis.language.toUpperCase()}</strong>
          </p>
          <p className="text-[13px] leading-7 text-ink whitespace-pre-wrap">{analysis.translation}</p>
        </ResultBlock>
      )}

      {analysis.readability?.wordCount && (
        <ResultBlock icon={<BookOpen size={14} className="text-sky-500" />} title="Readability">
          <div className="space-y-2">
            {analysis.readability.fleschKincaid !== null && (
              <Row
                label="Flesch-Kincaid grade"
                value={Number(analysis.readability.fleschKincaid).toFixed(1)}
              />
            )}
            <Row label="Word count" value={analysis.readability.wordCount?.toLocaleString()} />
          </div>
        </ResultBlock>
      )}

      {analysis.processingTimeMs && (
        <p className="text-[11px] text-muted text-center">
          Completed in {(analysis.processingTimeMs / 1000).toFixed(1)}s
        </p>
      )}

      <div className="flex flex-col gap-2 pt-2 border-t border-black/[0.09]">
        <button
          onClick={() => copyText(analysis.summary || analysis.translation || '', 'Summary copied!')}
          className="btn-primary justify-center text-[13px] py-2.5"
        >
          <Copy size={14} />
          Copy summary
        </button>
        <button
          onClick={downloadReport}
          className="btn-outline justify-center text-[13px] py-2.5"
        >
          <Download size={14} />
          Download PDF report
        </button>
        <button
          onClick={shareResult}
          className="btn-ghost justify-center text-[13px]"
        >
          <Share2 size={14} />
          Share link
        </button>
      </div>
    </div>
  );
}

function ResultBlock({ icon, title, children }) {
  return (
    <div className="bg-[#fbfaf7] rounded-2xl p-5 border border-black/[0.06] shadow-[0_1px_0_rgba(0,0,0,0.02)]">
      <h4 className="text-[13px] font-semibold flex items-center gap-2 mb-4">
        {icon}
        {title}
      </h4>
      {children}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 text-[13px]">
      <span className="text-muted">{label}</span>
      <strong className="text-right">{value}</strong>
    </div>
  );
}

function EmptyState({ text }) {
  return <p className="text-[13px] text-muted leading-6">{text}</p>;
}

function sentenceCase(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function sentimentToneClass(value) {
  if (value === 'positive') return 'text-green-600';
  if (value === 'negative') return 'text-red-600';
  return 'text-muted';
}

function buildPrintableReport(analysis, document) {
  const title = document?.originalName || 'Document';
  const categories = (analysis.categories || []).join(', ') || 'Not available';
  const entities = (analysis.entities || [])
    .map((entity) => `${entity.type}: ${entity.value}`)
    .join('<br/>') || 'Not available';
  const keywords = (analysis.keywords || []).join(', ') || 'Not available';
  const translation = analysis.translation
    ? `<h3>Translation (${LANGUAGE_LABELS[analysis.language] || analysis.language})</h3><p>${escapeHtml(analysis.translation)}</p>`
    : '';

  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(title)} - DocuWise Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; color: #111827; line-height: 1.6; }
        h1, h2, h3 { margin: 0 0 12px; }
        h1 { font-size: 28px; }
        h2 { font-size: 18px; margin-top: 28px; }
        h3 { font-size: 15px; margin-top: 20px; }
        .muted { color: #6b7280; font-size: 13px; }
        .card { border: 1px solid #e5e7eb; border-radius: 14px; padding: 18px; margin-top: 16px; }
        .row { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; }
        .bar { height: 10px; background: #eef2f7; border-radius: 999px; overflow: hidden; margin: 6px 0 12px; }
        .fill { height: 100%; border-radius: 999px; }
      </style>
    </head>
    <body>
      <h1>DocuWise Analysis Report</h1>
      <p class="muted">${escapeHtml(title)}</p>

      <div class="card">
        <h2>Summary</h2>
        <p>${escapeHtml(analysis.summary || 'Not available')}</p>
      </div>

      <div class="card">
        <h2>Sentiment</h2>
        <div class="row"><span>Positive</span><strong>${analysis.sentiment?.positive ?? 0}%</strong></div>
        <div class="bar"><div class="fill" style="width:${analysis.sentiment?.positive ?? 0}%; background:#22c55e;"></div></div>
        <div class="row"><span>Neutral</span><strong>${analysis.sentiment?.neutral ?? 0}%</strong></div>
        <div class="bar"><div class="fill" style="width:${analysis.sentiment?.neutral ?? 0}%; background:#9ca3af;"></div></div>
        <div class="row"><span>Negative</span><strong>${analysis.sentiment?.negative ?? 0}%</strong></div>
        <div class="bar"><div class="fill" style="width:${analysis.sentiment?.negative ?? 0}%; background:#ef4444;"></div></div>
      </div>

      <div class="card"><h2>Categories</h2><p>${escapeHtml(categories)}</p></div>
      <div class="card"><h2>Key Entities</h2><p>${entities}</p></div>
      <div class="card"><h2>Top Keywords</h2><p>${escapeHtml(keywords)}</p></div>
      ${translation ? `<div class="card">${translation}</div>` : ''}
    </body>
  </html>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\n/g, '<br/>');
}
