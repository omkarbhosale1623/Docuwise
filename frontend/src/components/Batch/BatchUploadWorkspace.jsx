import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  CloudUpload,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Tags,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { documentService } from '../../services/documentService';
import { analysisService } from '../../services/analysisService';
import { useAuthStore } from '../../store/authStore';
import { formatFileSize } from '../../utils/formatters';
import { validateFile } from '../../utils/validators';

const ANALYSIS_TYPES = [
  {
    key: 'summarization',
    title: 'Summarization',
    description: 'Focus the batch insights on shared document summaries and narrative overlap.',
    icon: Sparkles,
  },
  {
    key: 'sentiment',
    title: 'Sentiment',
    description: 'Focus the batch insights on tone, polarity, and mood across the set.',
    icon: Brain,
  },
  {
    key: 'keywords',
    title: 'Keyword extraction',
    description: 'Focus the batch insights on recurring phrases and common terms.',
    icon: Tags,
  },
];

export default function BatchUploadWorkspace() {
  const [items, setItems] = useState([]);
  const [analysisType, setAnalysisType] = useState('summarization');
  const [running, setRunning] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insights, setInsights] = useState(null);
  const { user } = useAuthStore();
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const stats = useMemo(() => {
    const total = items.length;
    const completed = items.filter((item) => item.status === 'completed').length;
    const failed = items.filter((item) => item.status === 'failed').length;
    const uploading = items.filter((item) => item.status === 'uploading').length;
    const processing = items.filter((item) => item.status === 'processing').length;

    const uploadProgress = total
      ? Math.round(items.reduce((sum, item) => sum + (item.uploadProgress || 0), 0) / total)
      : 0;

    const processingProgress = total
      ? Math.round(items.reduce((sum, item) => sum + (item.processingProgress || (item.status === 'completed' ? 100 : 0)), 0) / total)
      : 0;

    return {
      total,
      completed,
      failed,
      uploading,
      processing,
      uploadProgress,
      processingProgress,
    };
  }, [items]);

  const onDrop = (acceptedFiles) => {
    if (!acceptedFiles?.length) return;

    const nextItems = [];

    acceptedFiles.forEach((file) => {
      const error = validateFile(file);
      if (error) {
        toast.error(`${file.name}: ${error}`);
        return;
      }

      const id = makeId();
      nextItems.push({
        id,
        file,
        status: 'pending',
        uploadProgress: 0,
        processingProgress: 0,
        error: null,
        errorStage: null,
        document: null,
        analysis: null,
      });
    });

    if (nextItems.length > 0) {
      setItems((current) => [...current, ...nextItems]);
      setInsights(null);
    }
  };

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.txt'],
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    multiple: true,
    noClick: true,
    disabled: running,
  });

  const updateItem = (itemId, patch) => {
    setItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, ...(typeof patch === 'function' ? patch(item) : patch) } : item))
    );
  };

  const removeItem = (itemId) => {
    if (running) return;
    setItems((current) => current.filter((item) => item.id !== itemId));
    setInsights(null);
  };

  const clearAll = () => {
    if (running) return;
    setItems([]);
    setInsights(null);
  };

  const pollAnalysis = async (analysisId, itemId) => {
    const maxAttempts = 30;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const res = await analysisService.get(analysisId);
      const analysis = res.data.data.analysis;

      if (analysis.status === 'completed') {
        updateItem(itemId, {
          processingProgress: 100,
          analysis,
          status: 'completed',
          error: null,
          errorStage: null,
        });
        return analysis;
      }

      if (analysis.status === 'failed') {
        throw new Error(analysis.errorMessage || 'Analysis failed');
      }

      updateItem(itemId, {
        processingProgress: Math.min(95, 45 + attempt * 6),
      });

      await sleep(2500);
    }

    throw new Error('Analysis timed out');
  };

  const processItem = async (item) => {
    const language = user?.defaultLanguage || 'en';

    updateItem(item.id, {
      status: 'uploading',
      uploadProgress: 0,
      processingProgress: 0,
      error: null,
      errorStage: null,
    });

    let document = null;

    try {
      const uploadResponse = await documentService.upload(item.file, (pct) => {
        updateItem(item.id, { uploadProgress: pct });
      });

      document = uploadResponse.data.data.document;
      updateItem(item.id, {
        status: 'processing',
        uploadProgress: 100,
        processingProgress: 5,
        document,
      });
    } catch (error) {
      const message = error.response?.data?.message || 'Upload failed';
      updateItem(item.id, {
        status: 'failed',
        errorStage: 'upload',
        error: message,
      });
      throw error;
    }

    try {
      const runResponse = await analysisService.run({
        documentId: document._id,
        mode: 'all',
        language,
      });

      const analysisId = runResponse.data.data.analysisId;
      const analysis = await pollAnalysis(analysisId, item.id);
      return { document, analysis };
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Analysis failed';
      updateItem(item.id, {
        status: 'failed',
        errorStage: 'analysis',
        error: message,
      });
      throw error;
    }
  };

  const runBatch = async () => {
    const queue = items.filter((item) => item.status === 'pending' || item.status === 'failed');
    if (queue.length === 0) {
      toast.error('Add at least one file before starting the batch.');
      return;
    }

    setRunning(true);
    setInsights(null);

    try {
      let failures = 0;
      const completedResults = [];

      for (const item of queue) {
        if (item.status === 'completed') continue;
        try {
          const result = await processItem(item);
          if (result) completedResults.push(result);
        } catch {
          failures += 1;
        }
      }

      await refreshInsights(completedResults);
      if (failures > 0) {
        toast.error(`Batch finished with ${failures} failed file${failures === 1 ? '' : 's'}.`);
      } else {
        toast.success('Batch processing completed.');
      }
    } finally {
      setRunning(false);
    }
  };

  const retryItem = async (itemId) => {
    const item = items.find((entry) => entry.id === itemId);
    if (!item || running) return;

    setRunning(true);
    try {
      const result = await processItem(item);
      await refreshInsights(result ? [result] : []);
      toast.success(`${item.file.name} processed again.`);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Retry failed.');
    } finally {
      setRunning(false);
    }
  };

  const refreshInsights = async (latestResults = []) => {
    const completedFiles = collectInsightFiles(itemsRef.current, latestResults);

    if (completedFiles.length === 0) {
      setInsights(null);
      return;
    }

    setInsightsLoading(true);
    try {
      const response = await analysisService.batchInsights({
        analysisType,
        files: completedFiles,
      });
      setInsights(response.data.data.insights);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Batch insights could not be generated.');
    } finally {
      setInsightsLoading(false);
    }
  };

  React.useEffect(() => {
    if (running) return;
    if (!itemsRef.current.some((item) => item.status === 'completed' && item.analysis)) return;
    refreshInsights();
    // Recompute the combined report when the primary focus changes.
  }, [analysisType]);

  const completedCount = stats.completed;
  const failedCount = stats.failed;
  const allDone = items.length > 0 && completedCount + failedCount === items.length && !running && !insightsLoading;

  return (
    <div className="grid xl:grid-cols-[minmax(0,1.1fr)_380px] gap-6">
      <section className="space-y-6">
        <div className="card p-6 md:p-7">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-serif text-[28px]">Batch upload workspace</h2>
              <p className="text-[13px] text-muted mt-1">
                Upload multiple files, process them in one pass, and review combined AI insights.
              </p>
            </div>
            <button type="button" className="btn-outline" onClick={open} disabled={running}>
              <Upload size={14} />
              Add files
            </button>
          </div>

          <div
            {...getRootProps()}
            className={`rounded-[24px] border-2 border-dashed p-8 text-center transition-all select-none
              ${isDragActive ? 'border-accent bg-accent-light' : 'border-black/15 bg-[#fcfbf8] hover:border-accent/60'}
              ${running ? 'opacity-70 pointer-events-none' : ''}`}
          >
            <input {...getInputProps()} />
            <div className="mx-auto w-14 h-14 rounded-2xl bg-white border border-black/[0.08] flex items-center justify-center mb-4 shadow-sm">
              <CloudUpload size={24} className="text-muted" />
            </div>
            <h3 className="text-[18px] font-semibold mb-1">
              {isDragActive ? 'Drop files to add them to the batch' : 'Drag and drop multiple files here'}
            </h3>
            <p className="text-[13px] text-muted mb-5">
              Or use the file picker. Supported formats: PDF, DOCX, and TXT up to 50MB each.
            </p>
            <button type="button" className="btn-primary px-5 py-2.5" onClick={open}>
              Choose files
            </button>
          </div>
        </div>

        <div className="card p-6 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[16px] font-semibold">Analysis options</h3>
              <p className="text-[13px] text-muted">Choose the primary lens for the combined batch report.</p>
            </div>
            <span className="badge bg-surface2 text-ink">
              {items.length} file{items.length === 1 ? '' : 's'} queued
            </span>
          </div>

          <div className="grid md:grid-cols-3 gap-3">
            {ANALYSIS_TYPES.map((option) => {
              const Icon = option.icon;
              const active = analysisType === option.key;

              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setAnalysisType(option.key)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    active ? 'border-accent bg-accent-light shadow-sm' : 'border-black/10 bg-white hover:border-accent/40'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${active ? 'bg-accent text-white' : 'bg-surface2 text-muted'}`}>
                      <Icon size={16} />
                    </span>
                    <span className="text-[14px] font-semibold">{option.title}</span>
                  </div>
                  <p className="text-[12px] text-muted leading-5">{option.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card p-6 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[16px] font-semibold">File list</h3>
              <p className="text-[13px] text-muted">Track each file as it uploads, processes, and completes.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-outline" onClick={runBatch} disabled={running || items.length === 0}>
                {running ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {running ? 'Processing...' : 'Start batch'}
              </button>
              <button type="button" className="btn-ghost" onClick={clearAll} disabled={running || items.length === 0}>
                Clear all
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <EmptyList />
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <FileRow
                  key={item.id}
                  item={item}
                  onRetry={() => retryItem(item.id)}
                  onRemove={() => removeItem(item.id)}
                  disabled={running}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <aside className="space-y-6">
        <div className="card p-6 md:p-7">
          <h3 className="text-[16px] font-semibold mb-4">Batch summary</h3>
          <div className="grid grid-cols-2 gap-3">
            <Metric label="Total" value={stats.total} tone="bg-surface2 text-ink" />
            <Metric label="Completed" value={stats.completed} tone="bg-green-50 text-green-700" />
            <Metric label="Failed" value={stats.failed} tone="bg-red-50 text-red-700" />
            <Metric label="Processing" value={stats.processing + stats.uploading} tone="bg-amber-50 text-amber-700" />
          </div>

          <div className="mt-5 space-y-4">
            <ProgressBlock label="Upload progress" value={stats.uploadProgress} />
            <ProgressBlock label="Processing progress" value={stats.processingProgress} />
          </div>
        </div>

        <div className="card p-6 md:p-7">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[16px] font-semibold">Results dashboard</h3>
              <p className="text-[13px] text-muted">AI output for the completed portion of the batch.</p>
            </div>
            {insightsLoading && <Loader2 size={16} className="animate-spin text-muted" />}
          </div>

          {insights ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#fbfaf7] border border-black/[0.06] p-4">
                <p className="text-[11px] uppercase tracking-wide text-muted mb-2">Combined insight</p>
                <p className="text-[13px] leading-6 text-ink">{insights.summary}</p>
              </div>

              <InsightList title="Common themes" items={insights.commonThemes} emptyText="No repeated themes were identified yet." />
              <InsightList title="Highlights" items={insights.highlights} emptyText="No highlights are available yet." />
              <InsightList title="Recommendations" items={insights.recommendations} emptyText="No recommendations are available yet." />

              <div className="rounded-2xl bg-surface2 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted mb-1">Dominant sentiment</p>
                <p className={`text-[14px] font-semibold ${sentimentToneClass(insights.dominantSentiment)}`}>
                  {sentenceCase(insights.dominantSentiment || 'neutral')}
                </p>
              </div>
            </div>
          ) : (
            <EmptyResults allDone={allDone} />
          )}
        </div>
      </aside>
    </div>
  );
}

function FileRow({ item, onRetry, onRemove, disabled }) {
  const statusTone = statusToneClass(item.status);
  const StatusIcon = statusIcon(item.status);

  return (
    <div className="rounded-2xl border border-black/[0.07] bg-white p-4 shadow-[0_1px_0_rgba(0,0,0,0.02)]">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-surface2 border border-black/[0.06] flex items-center justify-center shrink-0">
            <FileText size={18} className="text-muted" />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold truncate">{item.file.name}</p>
            <p className="text-[12px] text-muted mt-0.5">
              {formatFileSize(item.file.size)} · {item.file.name.split('.').pop().toUpperCase()}
            </p>
            {item.error && (
              <p className="text-[12px] text-red-600 mt-2 flex items-center gap-1.5">
                <AlertCircle size={13} />
                {item.error}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`badge ${statusTone}`}>
            <StatusIcon size={12} className={item.status === 'processing' || item.status === 'uploading' ? 'animate-spin' : ''} />
            {item.status}
          </span>
          {item.status === 'failed' && (
            <button type="button" className="btn-outline text-[12px] px-3 py-2" onClick={onRetry} disabled={disabled}>
              <RefreshCw size={13} />
              Retry
            </button>
          )}
          <button type="button" className="btn-ghost text-[12px] px-3 py-2" onClick={onRemove} disabled={disabled}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <MiniProgress label="Upload" value={item.uploadProgress || 0} />
        <MiniProgress label="Processing" value={item.processingProgress || 0} active={item.status === 'processing'} />
      </div>

      {item.analysis && item.status === 'completed' && (
        <div className="mt-4 grid md:grid-cols-[1.2fr_0.8fr] gap-3">
          <div className="rounded-2xl bg-[#fbfaf7] border border-black/[0.06] p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted mb-2">Summary</p>
            <p className="text-[13px] text-ink leading-6 line-clamp-4">{item.analysis.summary || 'No summary available.'}</p>
          </div>
          <div className="rounded-2xl bg-[#fbfaf7] border border-black/[0.06] p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted mb-2">Top keywords</p>
            <div className="flex flex-wrap gap-2">
              {(item.analysis.keywords || []).slice(0, 6).map((keyword) => (
                <span key={keyword} className="badge bg-white border border-black/[0.06] text-[11px]">
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, tone }) {
  return (
    <div className={`rounded-2xl px-4 py-3 ${tone}`}>
      <p className="text-[11px] uppercase tracking-wide opacity-80">{label}</p>
      <p className="text-[24px] font-semibold leading-none mt-2">{value}</p>
    </div>
  );
}

function ProgressBlock({ label, value }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[12px] text-muted">{label}</span>
        <span className="text-[12px] font-medium text-ink">{value}%</span>
      </div>
      <div className="h-2 bg-surface2 rounded-full overflow-hidden">
        <div className="h-full bg-accent rounded-full transition-all duration-300" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function MiniProgress({ label, value, active = false }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 text-[12px] text-muted shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-surface2 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${active ? 'bg-accent progress-pulse' : 'bg-accent'}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-12 text-[12px] text-right text-ink shrink-0">{value}%</span>
    </div>
  );
}

function InsightList({ title, items, emptyText }) {
  return (
    <div className="rounded-2xl bg-[#fbfaf7] border border-black/[0.06] p-4">
      <p className="text-[11px] uppercase tracking-wide text-muted mb-2">{title}</p>
      {items?.length ? (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li key={`${title}-${index}`} className="text-[13px] text-ink leading-6 flex gap-2">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-current shrink-0 opacity-60" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted leading-6">{emptyText}</p>
      )}
    </div>
  );
}

function EmptyList() {
  return (
    <div className="rounded-2xl border border-dashed border-black/15 bg-[#fcfbf8] px-6 py-10 text-center">
      <p className="text-[15px] font-medium mb-2">No files in the batch yet</p>
      <p className="text-[13px] text-muted">Add a few documents to see per-file progress and batch-level analysis.</p>
    </div>
  );
}

function EmptyResults({ allDone }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/15 bg-[#fcfbf8] px-6 py-10 text-center">
      <p className="text-[15px] font-medium mb-2">{allDone ? 'Batch finished' : 'Results will appear here'}</p>
      <p className="text-[13px] text-muted">
        {allDone
          ? 'The batch completed, but no combined insight was generated yet. Try refreshing the insights panel.'
          : 'Run the batch to generate summaries, sentiment, keywords, and a combined insight panel.'}
      </p>
    </div>
  );
}

function statusToneClass(status) {
  if (status === 'completed') return 'bg-green-50 text-green-700';
  if (status === 'failed') return 'bg-red-50 text-red-700';
  if (status === 'processing') return 'bg-amber-50 text-amber-700';
  if (status === 'uploading') return 'bg-blue-50 text-blue-700';
  return 'bg-surface2 text-muted';
}

function statusIcon(status) {
  if (status === 'completed') return CheckCircle2;
  if (status === 'failed') return XCircle;
  if (status === 'processing' || status === 'uploading') return Loader2;
  return FileText;
}

function sentenceCase(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function sentimentToneClass(value) {
  if (value === 'positive') return 'text-green-700';
  if (value === 'negative') return 'text-red-700';
  return 'text-muted';
}

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeDocumentId(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id) return String(value._id);
  return String(value);
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function collectInsightFiles(items, latestResults = []) {
  const files = [];
  const seen = new Set();

  const pushFile = (entry) => {
    if (!entry) return;
    const key = normalizeDocumentId(entry.documentId) || `${entry.name || ''}-${entry.summary || ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    files.push({
      name: entry.name || 'Document',
      summary: entry.summary || '',
      sentiment: entry.sentiment || null,
      keywords: Array.isArray(entry.keywords) ? entry.keywords : [],
      documentId: entry.documentId || null,
    });
  };

  items
    .filter((item) => item.status === 'completed' && item.analysis)
    .forEach((item) =>
      pushFile({
        documentId: normalizeDocumentId(item.document?._id || item.analysis?.document || item.id),
        name: item.document?.originalName || item.file?.name || 'Document',
        summary: item.analysis.summary || '',
        sentiment: item.analysis.sentiment || null,
        keywords: item.analysis.keywords || [],
      })
    );

  latestResults.forEach((result) =>
    pushFile({
      documentId: normalizeDocumentId(result.document?._id || result.documentId || result.analysis?.document || result.analysis?._id || result.analysisId || result.itemId),
      name: result.document?.originalName || result.document?.name || result.document?.originalFilename || result.fileName || result.name || 'Document',
      summary: result.analysis?.summary || result.summary || '',
      sentiment: result.analysis?.sentiment || result.sentiment || null,
      keywords: result.analysis?.keywords || result.keywords || [],
    })
  );

  return files;
}
