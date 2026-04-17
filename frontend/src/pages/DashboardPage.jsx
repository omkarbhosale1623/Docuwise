import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Upload, GitCompare, Users, Bell, CheckCircle2, Clock3 } from 'lucide-react';
import Sidebar from '../components/Layout/Sidebar';
import StatsRow from '../components/Dashboard/StatsRow';
import DocTable from '../components/Dashboard/DocTable';
import { useDocumentStore } from '../store/documentStore';
import { useAuthStore } from '../store/authStore';
import UploadZone from '../components/Analysis/UploadZone';
import { formatDate, fileTypeColor, modeBadgeClass, modeLabel } from '../utils/formatters';
import { documentService } from '../services/documentService';
import { analysisService } from '../services/analysisService';
import toast from 'react-hot-toast';

const TOOL_GUIDES = [
  {
    title: 'Compare docs',
    when: 'Use this when you need to review differences between two versions, vendors, or contracts.',
    how: 'Upload or select two files, then compare summaries, keywords, and sentiment side by side.',
  },
  {
    title: 'Batch upload',
    when: 'Use this for repeated work across many files with the same analysis mode.',
    how: 'Drop multiple files here or automate it with the API if you are processing a queue.',
  },
  {
    title: 'Collaboration',
    when: 'Use this when up to three partners need to review the same document results.',
    how: 'Choose a document, add partner names and emails, then save the collaboration list.',
  },
  {
    title: 'Live activity',
    when: 'Use this to monitor running jobs and quickly revisit completed ones.',
    how: 'Open the activity panel or navbar bell to watch in-progress and recent analyses.',
  },
];

export default function DashboardPage() {
  const [view, setView] = useState('overview');
  const [activity, setActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [partners, setPartners] = useState([{ name: '', email: '', role: 'editor' }]);

  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { analyses, documents, fetchAnalyses, fetchDocuments, loading } = useDocumentStore();

  useEffect(() => {
    fetchAnalyses();
    fetchDocuments();
  }, [fetchAnalyses, fetchDocuments]);

  useEffect(() => {
    let active = true;

    const loadActivity = async () => {
      setActivityLoading(true);
      try {
        const res = await analysisService.activity();
        if (active) {
          setActivity(res.data.data.items || []);
        }
      } catch {
        if (active) {
          setActivity([]);
        }
      } finally {
        if (active) {
          setActivityLoading(false);
        }
      }
    };

    loadActivity();
    const interval = window.setInterval(loadActivity, 8000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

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

  return (
    <div className="flex" style={{ minHeight: 'calc(100vh - 60px)' }}>
      <Sidebar activeView={view} onViewChange={setView} />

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

            <div className="grid grid-cols-2 gap-4 my-7">
              {TOOL_GUIDES.map((guide) => (
                <div key={guide.title} className="card p-5">
                  <h3 className="text-[14px] font-semibold mb-2">{guide.title}</h3>
                  <p className="text-[12px] text-muted mb-2"><strong className="text-ink">When:</strong> {guide.when}</p>
                  <p className="text-[12px] text-muted"><strong className="text-ink">How:</strong> {guide.how}</p>
                </div>
              ))}
            </div>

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
          <ToolPage
            icon={<GitCompare size={18} />}
            title="Compare documents"
            desc="Use this when you need to review differences between two files."
            note="Tip: run full analysis on both documents first, then compare their summaries, categories, and sentiment."
          />
        )}

        {view === 'batch' && (
          <div className="fade-up">
            <div className="mb-7">
              <h1 className="font-serif text-[28px]">Batch upload</h1>
              <p className="text-[13px] text-muted mt-1">Use this for many files that should follow the same workflow.</p>
            </div>
            <div className="card p-8 mb-5">
              <p className="text-[13px] text-muted mb-4">
                Best for repeating the same analysis across many files. For very large sets, prefer the API page and automate the upload flow.
              </p>
              <UploadZone onUploaded={() => {
                toast.success('First file added. Continue from Analyse to process it.');
                navigate('/analyse');
              }} />
            </div>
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
              <select className="input mb-5" value={selectedDocId} onChange={(event) => setSelectedDocId(event.target.value)}>
                <option value="">Choose a document</option>
                {documents.map((doc) => (
                  <option key={doc._id} value={doc._id}>{doc.originalName}</option>
                ))}
              </select>

              <div className="space-y-4">
                {partners.map((partner, index) => (
                  <div key={`${partner.email}-${index}`} className="grid grid-cols-[1fr_1fr_130px_90px] gap-3 items-end">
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
                    <button type="button" className="btn-ghost justify-center" onClick={() => removePartner(index)} disabled={partners.length === 1}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 mt-6">
                <button type="button" className="btn-outline" onClick={addPartner}>
                  <Users size={14} />
                  Add partner
                </button>
                <button type="button" className="btn-accent" onClick={savePartners}>
                  Save collaborators
                </button>
              </div>
            </div>

            {selectedDocument?.collaborators?.length > 0 && (
              <div className="card p-6">
                <h3 className="text-[14px] font-semibold mb-3">Current partners</h3>
                <div className="space-y-2">
                  {selectedDocument.collaborators.map((partner) => (
                    <div key={partner.email} className="flex items-center justify-between rounded-xl bg-surface2 px-4 py-3">
                      <div>
                        <p className="text-[13px] font-medium">{partner.name}</p>
                        <p className="text-[12px] text-muted">{partner.email}</p>
                      </div>
                      <span className="badge bg-blue-50 text-blue-700">{partner.role}</span>
                    </div>
                  ))}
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
                <p className="text-[13px] text-muted mt-1">Watch running jobs and revisit recent ones.</p>
              </div>
              <span className="badge bg-amber-50 text-amber-700">
                <Clock3 size={12} />
                {activityLoading ? 'Refreshing' : 'Auto-refresh on'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="card p-6">
                <h3 className="text-[14px] font-semibold mb-4">Running now</h3>
                <div className="space-y-3">
                  {activity.filter((item) => item.status === 'processing' || item.status === 'pending').map((item) => (
                    <ActivityRow key={item.id} item={item} />
                  ))}
                  {!activity.some((item) => item.status === 'processing' || item.status === 'pending') && (
                    <p className="text-[13px] text-muted">No live tasks at the moment.</p>
                  )}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-[14px] font-semibold mb-4">Previous tasks</h3>
                <div className="space-y-3">
                  {activity.filter((item) => item.status !== 'processing' && item.status !== 'pending').slice(0, 8).map((item) => (
                    <ActivityRow key={item.id} item={item} />
                  ))}
                  {!activity.some((item) => item.status !== 'processing' && item.status !== 'pending') && (
                    <p className="text-[13px] text-muted">Completed and failed jobs will appear here.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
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

function ActivityRow({ item }) {
  return (
    <div className="rounded-xl bg-[#fbfaf7] border border-black/[0.06] px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-ink truncate">{item.documentName}</p>
        <span className={`badge ${item.status === 'completed' ? 'bg-green-50 text-green-700' : item.status === 'failed' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
          {item.status === 'completed' ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
          {item.status}
        </span>
      </div>
      <p className="text-[12px] text-muted mt-1">{modeLabel(item.mode)}</p>
      <p className="text-[12px] text-ink mt-2">{item.message}</p>
      <p className="text-[11px] text-muted mt-2">{formatDate(item.updatedAt || item.createdAt)}</p>
    </div>
  );
}
