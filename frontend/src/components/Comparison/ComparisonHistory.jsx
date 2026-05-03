import React from 'react';
import { Trash2 } from 'lucide-react';
import { formatDate, truncate } from '../../utils/formatters';

export default function ComparisonHistory({ comparisons, onSelect, onDelete }) {
  if (!comparisons.length) {
    return (
      <div className="card p-5 text-[13px] text-muted">
        No comparison history yet.
      </div>
    );
  }

  return (
    <div className="card p-4">
      <div className="space-y-2">
        {comparisons.map((comparison) => {
          const score = Number(comparison?.results?.similarityScore || 0);
          const tone = score > 70 ? 'bg-green-50 text-green-700' : score >= 40 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700';
          return (
            <button
              key={comparison._id}
              type="button"
              className="w-full rounded-xl border border-black/[0.06] bg-[#fbfaf7] px-4 py-3 text-left hover:border-black/15 transition-all"
              onClick={() => onSelect(comparison._id)}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-ink truncate">
                    {truncate(comparison.documentA?.originalName || 'Document A', 22)}
                    <span className="text-accent mx-1">vs</span>
                    {truncate(comparison.documentB?.originalName || 'Document B', 22)}
                  </p>
                  <p className="text-[11px] text-muted mt-1">{formatDate(comparison.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${tone}`}>{score}%</span>
                  <span
                    role="button"
                    tabIndex={0}
                    className="p-1.5 rounded-md hover:bg-red-50 text-red-600"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDelete(comparison._id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        event.stopPropagation();
                        onDelete(comparison._id);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
