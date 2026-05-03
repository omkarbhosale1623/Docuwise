import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Users, CheckCircle2, Clock3, Activity, ChevronDown, ChevronUp } from 'lucide-react';
import Sidebar from '../components/Layout/Sidebar';
import StatsRow from '../components/Dashboard/StatsRow';
import DocTable from '../components/Dashboard/DocTable';
import { useDocumentStore } from '../store/documentStore';
import { useAuthStore } from '../store/authStore';
import { useActivityStore } from '../store/activityStore';
import { useComparisonStore } from '../store/comparisonStore';
import { useCollabStore } from '../store/collabStore';
import BatchUploadWorkspace from '../components/Batch/BatchUploadWorkspace';
import { formatDate, fileTypeColor, modeBadgeClass, modeLabel, truncate } from '../utils/formatters';
import { documentService } from '../services/documentService';
import toast from 'react-hot-toast';
import ToolGuideModal from '../components/Dashboard/ToolGuideModel';
import ComparisonSetup from '../components/Comparison/ComparisonSetup';
import ComparisonResult from '../components/Comparison/ComparisonResult';
import ComparisonHistory from '../components/Comparison/ComparisonHistory';
import CollabSummaryBar from '../components/Collaboration/CollabSummaryBar';
import CommentThread from '../components/Collaboration/CommentThread';
import CommentInput from '../components/Collaboration/CommentInput';
import CollabEventFeed from '../components/Collaboration/CollabEventFeed';
import RolePermissionsInfo from '../components/Collaboration/RolePermissionsInfo';

export default function DashboardPage() {
  const [view, setView] = useState('overview');
  const [activeGuide, setActiveGuide] = useState(null);
  const [showComparisonHistory, setShowComparisonHistory] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [partners, setPartners] = useState([{ name: '', email: '', role: 'editor' }]);

  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const { analyses, documents, fetchAnalyses, fetchDocuments, loading } = useDocumentStore();
  const {
    comments,
    events: collabEvents,
    summary: collabSummary,
    loading: collabLoading,
    submitting: collabSubmitting,
    sseConnected: collabSseConnected,
    filters: collabFilters,
    init: initCollab,
    cleanup: cleanupCollab,
    addComment,
    editComment,
    resolveComment,
    removeComment,
    addReaction,
    setFilter: setCollabFilter,
  } = useCollabStore();
  const {
    comparisons,
    currentComparison,
    comparing,
    createComparison,
    fetchComparisons,
    fetchComparison,
    removeComparison,
  } = useComparisonStore();
  const {
    items: activityItems,
    stats: activityStats,
    page: activityPage,
    hasMore,
    loading: activityLoading,
    statsLoading,
    filters,
    sseConnected,
    fetchActivity,
    fetchMore,
    fetchStats,
    setFilter,
    clearFilters,
    connectSSE,
    disconnectSSE,
  } = useActivityStore();

  useEffect(() => {
    fetchAnalyses();
    fetchDocuments();
    fetchComparisons();
  }, [fetchAnalyses, fetchComparisons, fetchDocuments]);

  useEffect(() => {
    const queryView = new URLSearchParams(location.search).get('view');
    if (queryView) setView(queryView);
  }, [location.search]);

  useEffect(() => {
    if (view !== 'activity') {
      disconnectSSE();
      return;
    }

    fetchStats();
    fetchActivity(1);
    connectSSE();
    return () => {
      disconnectSSE();
    };
  }, [view, connectSSE, disconnectSSE, fetchActivity, fetchStats]);

  useEffect(() => {
    if (view !== 'collaboration' || !selectedDocId) return undefined;
    initCollab(selectedDocId);
    return () => cleanupCollab();
  }, [view, selectedDocId, initCollab, cleanupCollab]);

  useEffect(() => {
    if (view === 'collaboration') return undefined;
    cleanupCollab();
    return undefined;
  }, [view, cleanupCollab]);

  const selectedDocument = useMemo(
    () => documents.find((doc) => doc._id === selectedDocId),
    [documents, selectedDocId]
  );

  useEffect(() => {
    if (selectedDocument?.collaborators?.length) {
      setPartners(selectedDocument.collaborators.map((partner) => ({
        name: partner.name || '',
        email: partner.email || '',
        role: partner.role || 'editor',
      })));
      return;
    }

    setPartners([{ name: '', email: '', role: 'editor' }]);
  }, [selectedDocument]);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const addPartner = () => {
    if (partners.length >= 3) {
      toast.error('You can add up to 3 collaborators.');
      return;
    }

    setPartners((current) => [...current, { name: '', email: '', role: 'editor' }]);
  };

  const updatePartner = (index, key, value) => {
    setPartners((current) => current.map((partner, partnerIndex) => (
      partnerIndex === index ? { ...partner, [key]: value } : partner
    )));
  };

  const removePartner = (index) => {
    setPartners((current) => current.filter((_, partnerIndex) => partnerIndex !== index));
  };

  const savePartners = async () => {
    if (!selectedDocId) {
      toast.error('Choose a document first.');
      return;
    }

    const validPartners = partners.filter((partner) => partner.name.trim() && partner.email.trim());

    try {
      await documentService.updateCollaborators(selectedDocId, validPartners);
      await fetchDocuments();
      toast.success('Collaborators updated.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save collaborators.');
    }
  };

  const handleCompare = async (documentAId, documentBId, mode) => {
    const result = await createComparison(documentAId, documentBId, mode);
    if (!result.success) {
      toast.error(result.message || 'Comparison failed');
      return;
    }
    toast.success('Comparison completed');
    fetchComparisons();
  };

  return (
    <div className="flex" style={{ minHeight: 'calc(100vh - 60px)' }}>
      <Sidebar activeView={view} onViewChange={setView} onToolClick={setActiveGuide} />

      <main className="flex-1 p-8 bg-bg overflow-y-auto">
        {view === 'overview' && (
          <div className="fade-up">
            <div className="flex items-start justify-between mb-7">
              <div>
                <h1 className="font-serif text-[28px]">{greeting()} {user?.firstName}</h1>
                <p className="text-[13px] text-muted mt-1">Your workspace is ready for unlimited analysis and export.</p>
              </div>
              <button onClick={() => navigate('/analyse')} className="btn-primary gap-2">
                <Plus size={15} />
                New analysis
              </button>
            </div>

            <StatsRow analyses={analyses} documents={documents} user={user} />

            <DocTable analyses={analyses.filter((analysis) => analysis.status === 'completed')} />
          </div>
        )}

        {view === 'library' && (
          <div className="fade-up">
            <div className="flex items-start justify-between mb-7">
              <div>
                <h1 className="font-serif text-[28px]">Document library</h1>
                <p className="text-[13px] text-muted mt-1">All analysed and uploaded documents in one place</p>
              </div>
              <button onClick={() => navigate('/analyse')} className="btn-primary">+ New analysis</button>
            </div>
            {loading ? (
              <div className="text-center py-16 text-muted text-[13px]">Loading…</div>
            ) : analyses.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-[15px] font-medium mb-2">No documents yet</p>
                <p className="text-[13px] text-muted mb-6">Upload your first document to get started</p>
                <button onClick={() => navigate('/analyse')} className="btn-accent">Upload document</button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                {analyses.filter((analysis) => analysis.document).map((analysis) => {
                  const doc = analysis.document;
                  const color = fileTypeColor(doc?.fileType);
                  return (
                    <div
                      key={analysis._id}
                      className="card p-5 cursor-pointer hover:-translate-y-0.5 hover:shadow-md transition-all"
                      onClick={() => navigate(`/analyse/${analysis._id}`)}
                    >
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-4" style={{ background: color.bg }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color.color} strokeWidth="1.5">
                          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      </div>
                      <p className="text-[13px] font-semibold mb-1 truncate">{doc?.originalName}</p>
                      <div className="flex items-center justify-between mt-3">
                        <span className={`badge ${modeBadgeClass(analysis.mode)} text-[10px]`}>{modeLabel(analysis.mode)}</span>
                        <span className="text-[11px] text-muted">{formatDate(analysis.createdAt)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {view === 'compare' && (
          <div className="fade-up">
            <div className="mb-7">
              <h1 className="font-serif text-[28px]">Compare documents</h1>
              <p className="text-[13px] text-muted mt-1">Run side-by-side AI comparison across two selected files.</p>
            </div>

            <ComparisonSetup
              documents={documents}
              comparing={comparing}
              onCompare={handleCompare}
            />

            {currentComparison?.status === 'completed' && (
              <ComparisonResult comparison={currentComparison} />
            )}

            <div className="mb-3">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setShowComparisonHistory((value) => !value)}
              >
                {showComparisonHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {showComparisonHistory ? 'Hide history' : 'Show history'}
              </button>
            </div>

            {showComparisonHistory && (
              <ComparisonHistory
                comparisons={comparisons}
                onSelect={fetchComparison}
                onDelete={async (id) => {
                  const result = await removeComparison(id);
                  if (!result.success) {
                    toast.error(result.message || 'Delete failed');
                    return;
                  }
                  toast.success('Comparison removed');
                }}
              />
            )}
          </div>
        )}

        {view === 'batch' && (
          <div className="fade-up">
            <div className="mb-7">
              <h1 className="font-serif text-[28px]">Batch upload</h1>
              <p className="text-[13px] text-muted mt-1">Upload a queue of files, process them together, and review a combined AI report.</p>
            </div>
            <BatchUploadWorkspace />
          </div>
        )}

        {view === 'collaboration' && (
          <div className="fade-up">
            <div className="mb-7">
              <h1 className="font-serif text-[28px]">Collaboration</h1>
              <p className="text-[13px] text-muted mt-1">Add up to three partners so the document is ready for shared review.</p>
            </div>

            <div className="card p-6 mb-5">
              <label className="text-[13px] font-medium block mb-2">Select a document</label>
              <select className="input" value={selectedDocId} onChange={(event) => setSelectedDocId(event.target.value)}>
                <option value="">Choose a document</option>
                {documents.map((doc) => (
                  <option key={doc._id} value={doc._id}>{doc.originalName}</option>
                ))}
              </select>
            </div>

            {!selectedDocId ? (
              <div className="card p-8 text-center text-[13px] text-muted">
                Select a document to start collaborating
              </div>
            ) : (
              <div className="grid grid-cols-[1fr_1fr_320px] gap-4">
                <div className="col-span-2">
                  <CollabSummaryBar summary={collabSummary} />

                  <div className="card p-4 mb-4 relative">
                    {collabLoading && (
                      <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] rounded-xl flex items-center justify-center z-10">
                        <div className="w-5 h-5 border-2 border-slate-300 border-t-accent rounded-full animate-spin" />
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex gap-2">
                        <button type="button" className={collabFilters.resolved === null ? 'btn-accent' : 'btn-outline'} onClick={() => setCollabFilter('resolved', null)}>All</button>
                        <button type="button" className={collabFilters.resolved === false ? 'btn-accent' : 'btn-outline'} onClick={() => setCollabFilter('resolved', false)}>Unresolved</button>
                        <button type="button" className={collabFilters.resolved === true ? 'btn-accent' : 'btn-outline'} onClick={() => setCollabFilter('resolved', true)}>Resolved</button>
                      </div>
                      <div className="flex items-center gap-2 text-[12px]">
                        <span className={`w-2 h-2 rounded-full ${collabSseConnected ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`} />
                        <span className={collabSseConnected ? 'text-green-700' : 'text-muted'}>{collabSseConnected ? 'Live' : 'Offline'}</span>
                      </div>
                    </div>

                    <CommentInput
                      submitting={collabSubmitting}
                      placeholder="Share updates, ask questions, or leave feedback..."
                      onSubmit={async (content) => {
                        const result = await addComment(content);
                        if (!result?.success) {
                          toast.error(result?.message || 'Could not add comment');
                          return;
                        }
                        toast.success('Comment added');
                      }}
                    />

                    <div className="mt-4 max-h-[560px] overflow-y-auto space-y-3 pr-1">
                      {!comments.length && !collabLoading && (
                        <div className="rounded-xl border border-dashed border-black/10 bg-surface2 px-4 py-8 text-center text-[13px] text-muted">
                          No comments yet. Start the discussion.
                        </div>
                      )}
                      {comments.map((comment) => (
                        <CommentThread
                          key={comment._id}
                          comment={comment}
                          currentUserEmail={user?.email}
                          onResolve={async (id) => {
                            const result = await resolveComment(id);
                            if (!result?.success) return toast.error(result?.message || 'Could not resolve comment');
                            return toast.success('Comment resolved');
                          }}
                          onEdit={async (id, content) => {
                            const result = await editComment(id, content);
                            if (!result?.success) toast.error(result?.message || 'Could not edit comment');
                            else toast.success('Comment updated');
                            return result;
                          }}
                          onDelete={async (id) => {
                            const result = await removeComment(id);
                            if (!result?.success) return toast.error(result?.message || 'Could not delete comment');
                            return toast.success('Comment deleted');
                          }}
                          onReact={async (id, emoji) => {
                            const result = await addReaction(id, emoji);
                            if (!result?.success) toast.error(result?.message || 'Could not add reaction');
                            return result;
                          }}
                          onReply={async (parentId, content) => {
                            const result = await addComment(content, parentId);
                            if (!result?.success) toast.error(result?.message || 'Could not add reply');
                            else toast.success('Reply added');
                            return result;
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="card p-4">
                    <h3 className="text-[14px] font-semibold mb-3">Collaborators</h3>
                    <div className="space-y-4">
                      {partners.map((partner, index) => (
                        <div key={`${partner.email}-${index}`} className="border border-black/[0.06] rounded-xl p-3">
                          <div className="space-y-3">
                            <Field label={`Partner ${index + 1} name`}>
                              <input className="input" value={partner.name} onChange={(event) => updatePartner(index, 'name', event.target.value)} placeholder="Full name" />
                            </Field>
                            <Field label="Email">
                              <input className="input" value={partner.email} onChange={(event) => updatePartner(index, 'email', event.target.value)} placeholder="name@example.com" />
                            </Field>
                            <Field label="Role">
                              <select className="input" value={partner.role} onChange={(event) => updatePartner(index, 'role', event.target.value)}>
                                <option value="editor">Editor</option>
                                <option value="reviewer">Reviewer</option>
                                <option value="approver">Approver</option>
                              </select>
                            </Field>
                            <RolePermissionsInfo role={partner.role} />
                            <button type="button" className="btn-ghost justify-center w-full" onClick={() => removePartner(index)} disabled={partners.length === 1}>
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 mt-4">
                      <button type="button" className="btn-outline" onClick={addPartner}>
                        <Users size={14} />
                        Add partner
                      </button>
                      <button type="button" className="btn-accent" onClick={savePartners}>
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-black/10" />

                  <CollabEventFeed events={collabEvents} loading={collabLoading} />
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'activity' && (
          <div className="fade-up">
            <div className="flex items-start justify-between mb-7">
              <div>
                <h1 className="font-serif text-[28px]">Live activity</h1>
                <p className="text-[13px] text-muted mt-1">Track every analysis with filters, stats, and live updates.</p>
              </div>
              <span className={`badge ${sseConnected ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`} />
                {sseConnected ? 'Live' : 'Polling'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-3 mb-4">
              <StatPill label="Total analyses" value={statsLoading ? '—' : activityStats.totalAnalyses || 0} />
              <StatPill label="Completed today" value={statsLoading ? '—' : activityStats.completedToday || 0} />
              <StatPill label="Failed today" value={statsLoading ? '—' : activityStats.failedToday || 0} />
              <StatPill
                label="Avg processing time"
                value={statsLoading ? '—' : `${Number(activityStats.avgProcessingMs || 0) / 1000}s`}
              />
            </div>

            <div className="card p-4 mb-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap">
                  <select className="input w-[160px]" value={filters.status} onChange={(event) => setFilter('status', event.target.value)}>
                    <option value="">All status</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                    <option value="pending">Pending</option>
                  </select>

                  <select className="input w-[180px]" value={filters.mode} onChange={(event) => setFilter('mode', event.target.value)}>
                    <option value="">All modes</option>
                    <option value="all">Full analysis</option>
                    <option value="summarization">Summarization</option>
                    <option value="sentiment">Sentiment</option>
                    <option value="categorization">Categorization</option>
                  </select>

                  <input type="date" className="input w-[165px]" value={filters.dateFrom} onChange={(event) => setFilter('dateFrom', event.target.value)} />
                  <input type="date" className="input w-[165px]" value={filters.dateTo} onChange={(event) => setFilter('dateTo', event.target.value)} />

                  {(filters.status || filters.mode || filters.dateFrom || filters.dateTo) && (
                    <button type="button" className="btn-ghost" onClick={clearFilters}>Clear filters</button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[12px]">
                  <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`} />
                  <span className={sseConnected ? 'text-green-700' : 'text-muted'}>{sseConnected ? 'Live' : 'Polling'}</span>
                </div>
              </div>
            </div>

            <div className="card p-4">
              <div className="max-h-[500px] overflow-y-auto space-y-3 pr-1">
                {!activityItems.length && !activityLoading && (
                  <div className="rounded-2xl border border-dashed border-black/10 bg-surface2 py-12 text-center">
                    <Activity size={20} className="mx-auto text-muted mb-2" />
                    <p className="text-[13px] text-muted">No activity matches your filters</p>
                  </div>
                )}

                {activityItems.map((item) => (
                  <ActivityRow key={item.id} item={item} onOpen={() => navigate(`/analyse/${item.analysisId}`)} />
                ))}
              </div>

              {hasMore && (
                <div className="mt-4 flex justify-center">
                  <button type="button" className="btn-outline" onClick={fetchMore} disabled={activityLoading}>
                    {activityLoading && activityPage > 1 ? 'Loading...' : 'Load more'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {activeGuide && (
        <ToolGuideModal toolKey={activeGuide} onClose={() => setActiveGuide(null)} />
      )}
    </div>
  );
}

function ToolPage({ icon, title, desc, note }) {
  return (
    <div className="fade-up">
      <div className="mb-7">
        <div className="inline-flex items-center gap-2 badge bg-accent-light text-accent mb-3">{icon}{title}</div>
        <h1 className="font-serif text-[28px]">{title}</h1>
        <p className="text-[13px] text-muted mt-1">{desc}</p>
      </div>
      <div className="card p-12 text-center border-dashed border-2 border-black/20">
        <div className="text-4xl mb-4">📄</div>
        <h3 className="text-[16px] font-semibold mb-2">Feature guidance</h3>
        <p className="text-[13px] text-muted max-w-[520px] mx-auto">{note}</p>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-[12px] font-medium text-ink block mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function ActivityRow({ item, onOpen }) {
  const statusClass = item.status === 'completed'
    ? 'bg-green-50 text-green-700'
    : item.status === 'failed'
      ? 'bg-red-50 text-red-700'
      : 'bg-amber-50 text-amber-700';
  const dotColor = fileTypeColor(item.documentName?.split('.').pop()).bg;
  const processingSeconds = item.processingTimeMs ? `${(Number(item.processingTimeMs) / 1000).toFixed(1)}s` : '—';

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full rounded-xl bg-[#fbfaf7] border border-black/[0.06] px-4 py-3 text-left transition-all hover:border-black/15 ${item.status === 'processing' ? 'border-l-4 border-l-amber-300 animate-pulse' : ''}`}
    >
      <div className="grid grid-cols-[1.2fr_1fr_180px] items-center gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: dotColor }} />
            <p className="text-[13px] font-medium text-ink truncate">{truncate(item.documentName || 'Document', 40)}</p>
            <span className={`badge ${modeBadgeClass(item.mode)} text-[10px]`}>{modeLabel(item.mode)}</span>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`badge ${statusClass}`}>
              {item.status === 'completed' ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
              {item.status}
            </span>
          </div>
          <p className="text-[12px] text-muted truncate">{item.message}</p>
        </div>

        <div className="text-right">
          <p className="text-[12px] text-ink">{processingSeconds}</p>
          <p className="text-[11px] text-muted mt-1">{formatDate(item.createdAt)}</p>
        </div>
      </div>
    </button>
  );
}

function StatPill({ label, value }) {
  return (
    <div className="card px-4 py-3">
      <p className="font-semibold text-[22px] text-ink leading-none">{value}</p>
      <p className="text-[11px] text-muted mt-1">{label}</p>
    </div>
  );
}
