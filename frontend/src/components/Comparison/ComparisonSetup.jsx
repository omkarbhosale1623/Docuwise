import React, { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';

const modes = [
  { id: 'full', label: 'Full' },
  { id: 'summary', label: 'Summary only' },
  { id: 'sentiment', label: 'Sentiment only' },
  { id: 'structure', label: 'Structure only' },
];

export default function ComparisonSetup({ documents, onCompare, comparing }) {
  const [documentAId, setDocumentAId] = useState('');
  const [documentBId, setDocumentBId] = useState('');
  const [mode, setMode] = useState('full');

  const canCompare = useMemo(
    () => Boolean(documentAId && documentBId && documentAId !== documentBId && !comparing),
    [documentAId, documentBId, comparing]
  );

  return (
    <div className="card p-6 mb-5">
      <h3 className="text-[15px] font-semibold text-ink mb-4">Set up comparison</h3>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <label className="block">
          <span className="text-[12px] font-medium text-ink block mb-1.5">Document A</span>
          <select className="input" value={documentAId} onChange={(event) => setDocumentAId(event.target.value)}>
            <option value="">Choose document</option>
            {documents.map((doc) => (
              <option key={doc._id} value={doc._id} disabled={doc._id === documentBId}>
                {doc.originalName}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[12px] font-medium text-ink block mb-1.5">Document B</span>
          <select className="input" value={documentBId} onChange={(event) => setDocumentBId(event.target.value)}>
            <option value="">Choose document</option>
            {documents.map((doc) => (
              <option key={doc._id} value={doc._id} disabled={doc._id === documentAId}>
                {doc.originalName}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {modes.map((option) => (
          <button
            key={option.id}
            type="button"
            className={mode === option.id ? 'btn-accent' : 'btn-outline'}
            onClick={() => setMode(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="btn-primary"
        disabled={!canCompare}
        onClick={() => onCompare(documentAId, documentBId, mode)}
      >
        {comparing && <Loader2 size={14} className="animate-spin" />}
        Compare documents
      </button>

      {comparing && (
        <div className="mt-4 rounded-xl bg-surface2 border border-black/[0.06] px-4 py-3 flex items-center gap-2 text-[13px] text-muted">
          <Loader2 size={14} className="animate-spin" />
          Analysing both documents...
        </div>
      )}
    </div>
  );
}
