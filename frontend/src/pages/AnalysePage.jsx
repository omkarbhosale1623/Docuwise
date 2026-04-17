import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  Loader2,
  Download,
  Highlighter,
  Search,
  Languages,
} from 'lucide-react';
import UploadZone from '../components/Analysis/UploadZone';
import ModeSelector from '../components/Analysis/ModeSelector';
import ResultPanel from '../components/Analysis/ResultPanel';
import QAChat from '../components/Analysis/QAChat';
import { useDocumentStore } from '../store/documentStore';
import { useAuthStore } from '../store/authStore';
import { formatDate, formatFileSize } from '../utils/formatters';
import { analysisService } from '../services/analysisService';
import toast from 'react-hot-toast';

const LEGEND_ITEMS = [
  { key: 'neutral', label: 'Highlights on', tone: 'bg-surface2 text-muted border border-black/10' },
  { key: 'positive', label: 'Positive', tone: 'bg-green-50 text-green-700' },
  { key: 'negative', label: 'Negative', tone: 'bg-red-50 text-red-700' },
  { key: 'keyword', label: 'Key phrase', tone: 'bg-blue-50 text-blue-700' },
  { key: 'entity', label: 'Entity', tone: 'bg-amber-50 text-amber-700' },
];

const POSITIVE_PHRASES = [
  'strong',
  'growth',
  'improved',
  'increase',
  'record',
  'positive',
  'confidence',
  'momentum',
  'retention',
  'all-time high',
  'exceptional',
];

const NEGATIVE_PHRASES = [
  'decline',
  'pressure',
  'pressures',
  'risk',
  'headwind',
  'headwinds',
  'loss',
  'negative',
  'fluctuation',
  'concern',
  'macroeconomic',
];

export default function AnalysePage() {
  const { analysisId } = useParams();
  const navigate = useNavigate();

  const {
    currentDoc,
    currentAnalysis,
    runAnalysis,
    fetchAnalysis,
    analysing,
    clearCurrent,
  } = useDocumentStore();
  const user = useAuthStore((state) => state.user);

  const [mode, setMode] = useState('all');
  const [step, setStep] = useState('upload');
  const [selection, setSelection] = useState('');
  const [selectionTranslation, setSelectionTranslation] = useState('');
  const [selectionLoading, setSelectionLoading] = useState(false);

  useEffect(() => {
    if (analysisId) {
      fetchAnalysis(analysisId);
      setStep('result');
    } else {
      clearCurrent();
      setStep('upload');
    }
  }, [analysisId, clearCurrent, fetchAnalysis]);

  const handleUploaded = () => {
    setStep('mode');
  };

  const handleAnalyse = async () => {
    if (!currentDoc) return;

    toast('Analysing your document...', { icon: '🔍' });
    const res = await runAnalysis(currentDoc._id, mode, user?.defaultLanguage || 'en');

    if (res.success) {
      setStep('result');
      navigate(`/analyse/${res.analysis._id}`, { replace: true });
    } else {
      toast.error(res.message);
    }
  };

  const doc = currentAnalysis?.document || currentDoc;
  const previewText = doc?.extractedText || '';
  const highlightTerms = useMemo(
    () => buildHighlightTerms(currentAnalysis),
    [currentAnalysis]
  );

  const handleSelection = () => {
    const selected = window.getSelection()?.toString()?.trim() || '';
    setSelection(selected.length >= 2 ? selected.slice(0, 300) : '');
  };

  const translateSelection = async () => {
    if (!currentAnalysis?._id || !selection) return;
    setSelectionLoading(true);
    try {
      const res = await analysisService.selectionAction(currentAnalysis._id, {
        text: selection,
        action: 'translate',
        language: currentAnalysis.language || user?.defaultLanguage || 'en',
      });
      setSelectionTranslation(res.data.data.translation || '');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Selection translation failed.');
    } finally {
      setSelectionLoading(false);
    }
  };

  const webSearchSelection = async () => {
    if (!currentAnalysis?._id || !selection) return;
    try {
      const res = await analysisService.selectionAction(currentAnalysis._id, {
        text: selection,
        action: 'search',
      });
      const url = res.data.data.searchUrl;
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Search link could not be created.');
    }
  };

  if (step === 'result' && currentAnalysis) {
    return (
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] fade-up min-h-[calc(100vh-60px)]">
        <div className="p-6 md:p-8 bg-bg overflow-y-auto">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between mb-6">
            <div>
              <h1 className="font-serif text-[30px] leading-tight">Document analysis</h1>
              <p className="text-[14px] text-muted mt-2">
                {doc?.originalName} · {formatFileSize(doc?.fileSize)} · Uploaded {formatDate(doc?.createdAt || currentAnalysis.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <span className="badge bg-green-50 text-green-700 px-3 py-1.5">
                <CheckCircle size={12} />
                Analysed
              </span>
              <button
                onClick={() => toast.success('Download started!')}
                className="btn-outline text-[13px] px-4 py-2.5"
              >
                <Download size={14} />
                Export PDF
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-5">
            {LEGEND_ITEMS.map((item) => (
              <span
                key={item.key}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium ${item.tone}`}
              >
                {item.key === 'neutral' ? <Highlighter size={12} /> : <span className="w-1.5 h-1.5 rounded-full bg-current" />}
                {item.label}
              </span>
            ))}
          </div>

          <div className="card rounded-[24px] p-6 md:p-7 mb-6 shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-[14px] font-semibold text-ink">Document preview</p>
                <p className="text-[12px] text-muted">Select any word or sentence to web search it or translate it instantly.</p>
              </div>
              {selection && (
                <div className="flex gap-2">
                  <button type="button" className="btn-outline text-[12px] px-3 py-2" onClick={webSearchSelection}>
                    <Search size={13} />
                    Web search
                  </button>
                  <button type="button" className="btn-accent text-[12px] px-3 py-2" onClick={translateSelection} disabled={selectionLoading}>
                    <Languages size={13} />
                    {selectionLoading ? 'Translating…' : 'Translate'}
                  </button>
                </div>
              )}
            </div>

            {selection && (
              <div className="rounded-2xl bg-surface2 px-4 py-3 mb-4">
                <p className="text-[11px] uppercase tracking-wide text-muted mb-1">Selected text</p>
                <p className="text-[13px] text-ink">{selection}</p>
                {selectionTranslation && (
                  <>
                    <p className="text-[11px] uppercase tracking-wide text-muted mt-3 mb-1">Translated output</p>
                    <p className="text-[13px] text-ink whitespace-pre-wrap">{selectionTranslation}</p>
                  </>
                )}
              </div>
            )}

            <div className="text-[15px] leading-10 text-ink whitespace-pre-wrap" onMouseUp={handleSelection}>
              {previewText ? (
                <HighlightedText text={previewText} terms={highlightTerms} />
              ) : (
                <p className="text-muted">Document preview is not available for this analysis yet.</p>
              )}
            </div>
          </div>

          <QAChat analysisId={currentAnalysis._id} initialHistory={currentAnalysis.qaHistory || []} />
        </div>

        <aside className="bg-white border-l border-black/[0.09] p-6 md:p-7 overflow-y-auto">
          <ResultPanel analysis={currentAnalysis} document={doc} />
        </aside>
      </div>
    );
  }

  if (analysing) {
    return (
      <div className="flex flex-col items-center justify-center fade-up min-h-[calc(100vh-60px)]">
        <Loader2 size={40} className="text-accent animate-spin mb-5" />
        <h2 className="font-serif text-[24px] mb-2">Analysing your document...</h2>
        <p className="text-[14px] text-muted">This usually takes 5-15 seconds</p>
      </div>
    );
  }

  return (
    <div className="max-w-[720px] mx-auto px-8 py-12 fade-up">
      <h1 className="font-serif text-[32px] mb-2">Analyse a document</h1>
      <p className="text-[14px] text-muted mb-10">
        Upload any .txt, .pdf, or .docx file and choose how you want to analyse it.
      </p>

      <div className="mb-8">
        <p className="section-eyebrow mb-3">Step 1 - Upload file</p>
        {currentDoc ? (
          <div className="card p-5 flex items-center gap-4">
            <CheckCircle size={20} className="text-green-500 shrink-0" />
            <div className="flex-1">
              <p className="text-[14px] font-semibold">{currentDoc.originalName}</p>
              <p className="text-[12px] text-muted">
                {formatFileSize(currentDoc.fileSize)} · {currentDoc.fileType?.toUpperCase()}
              </p>
            </div>
            <button
              onClick={() => {
                clearCurrent();
                setStep('upload');
              }}
              className="text-[12px] text-muted hover:text-ink bg-transparent border-none cursor-pointer"
            >
              Change
            </button>
          </div>
        ) : (
          <UploadZone onUploaded={handleUploaded} />
        )}
      </div>

      {(step === 'mode' || currentDoc) && (
        <div className="mb-8 fade-up">
          <p className="section-eyebrow mb-3">Step 2 - Choose analysis mode</p>
          <ModeSelector selected={mode} onChange={setMode} />
        </div>
      )}

      {currentDoc && (
        <div className="text-center fade-up">
          <button onClick={handleAnalyse} className="btn-accent px-12 py-4 text-[16px] rounded-xl">
            Analyse document →
          </button>
        </div>
      )}
    </div>
  );
}

function buildHighlightTerms(analysis) {
  if (!analysis) return [];

  const keywordTerms = (analysis.keywords || []).map((value) => ({
    value,
    kind: 'keyword',
    priority: 3,
  }));

  const entityTerms = (analysis.entities || []).map((entity) => ({
    value: entity.value,
    kind: 'entity',
    priority: 4,
  }));

  const positiveTerms = POSITIVE_PHRASES.map((value) => ({
    value,
    kind: 'positive',
    priority: 2,
  }));

  const negativeTerms = NEGATIVE_PHRASES.map((value) => ({
    value,
    kind: 'negative',
    priority: 2,
  }));

  const merged = [...entityTerms, ...keywordTerms, ...positiveTerms, ...negativeTerms]
    .filter((term) => term.value && term.value.trim().length >= 3)
    .sort((a, b) => b.value.length - a.value.length || b.priority - a.priority);

  const seen = new Set();
  return merged.filter((term) => {
    const key = `${term.kind}:${term.value.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function HighlightedText({ text, terms }) {
  if (!text) return null;
  if (!terms.length) return <>{text}</>;

  const segments = [];
  let cursor = 0;
  const lowerText = text.toLowerCase();

  while (cursor < text.length) {
    let match = null;

    for (const term of terms) {
      const index = lowerText.indexOf(term.value.toLowerCase(), cursor);
      if (index === -1) continue;

      if (!match || index < match.index || (index === match.index && term.value.length > match.term.value.length)) {
        match = { index, term };
      }
    }

    if (!match) {
      segments.push({ text: text.slice(cursor), kind: 'plain' });
      break;
    }

    if (match.index > cursor) {
      segments.push({ text: text.slice(cursor, match.index), kind: 'plain' });
    }

    const end = match.index + match.term.value.length;
    segments.push({
      text: text.slice(match.index, end),
      kind: match.term.kind,
    });
    cursor = end;
  }

  return (
    <>
      {segments.map((segment, index) =>
        segment.kind === 'plain' ? (
          <span key={index}>{segment.text}</span>
        ) : (
          <mark key={index} className={highlightClass(segment.kind)}>
            {segment.text}
          </mark>
        )
      )}
    </>
  );
}

function highlightClass(kind) {
  if (kind === 'positive') return 'bg-green-100 text-green-900 rounded px-1 py-0.5';
  if (kind === 'negative') return 'bg-red-100 text-red-900 rounded px-1 py-0.5';
  if (kind === 'entity') return 'bg-amber-100 text-amber-900 rounded px-1 py-0.5';
  if (kind === 'keyword') return 'bg-blue-100 text-blue-900 rounded px-1 py-0.5';
  return 'bg-surface2 text-ink rounded px-1 py-0.5';
}
