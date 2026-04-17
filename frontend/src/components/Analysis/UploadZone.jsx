import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText } from 'lucide-react';
import { useDocumentStore } from '../../store/documentStore';
import { validateFile } from '../../utils/validators';
import toast from 'react-hot-toast';

export default function UploadZone({ onUploaded }) {
  const { uploadDocument, uploading, uploadProgress } = useDocumentStore();

  const onDrop = useCallback(async (accepted) => {
    const file = accepted[0];
    if (!file) return;

    const err = validateFile(file);
    if (err) { toast.error(err); return; }

    const result = await uploadDocument(file);
    if (result.success) {
      toast.success(`${file.name} uploaded!`);
      onUploaded?.(result.document);
    } else {
      toast.error(result.message);
    }
  }, [uploadDocument, onUploaded]);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.txt'],
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    multiple: false,
    disabled: uploading,
    noClick: true,
  });

  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-2xl p-14 text-center cursor-pointer
                  transition-all duration-200 select-none
                  ${isDragActive ? 'border-accent bg-accent-light' : 'border-black/20 bg-white hover:border-accent/60 hover:bg-accent-light/30'}
                  ${uploading ? 'pointer-events-none opacity-70' : ''}`}
    >
      <input {...getInputProps()} />

      <div className="w-14 h-14 rounded-xl bg-surface2 border border-black/[0.09] flex items-center
                      justify-center mx-auto mb-4">
        {uploading
          ? <FileText size={24} className="text-muted animate-pulse" />
          : <Upload size={24} className="text-muted" />}
      </div>

      <h3 className="text-base font-semibold mb-1.5">
        {isDragActive ? 'Drop it here!' : 'Drag & drop your document'}
      </h3>
      <p className="text-[13px] text-muted mb-5">
        {uploading ? `Uploading… ${uploadProgress}%` : 'or click to browse — up to 50MB'}
      </p>

      <div className="flex gap-2 justify-center mb-6">
        {[
          { label: '.txt', cls: 'bg-teal-50 text-teal-700' },
          { label: '.pdf', cls: 'bg-red-50 text-red-700' },
          { label: '.docx', cls: 'bg-blue-50 text-blue-700' },
        ].map(({ label, cls }) => (
          <span key={label} className={`badge ${cls} text-[11px]`}>{label}</span>
        ))}
      </div>

      {!uploading && (
        <button type="button"
          className="btn-primary px-6 py-2.5 text-[13px]"
          onClick={(e) => {
            e.stopPropagation();
            open();
          }}>
          Choose file
        </button>
      )}

      {/* Progress bar */}
      {uploading && (
        <div className="mt-4 h-1 bg-surface2 rounded-full overflow-hidden max-w-xs mx-auto">
          <div className="h-full bg-accent rounded-full transition-all duration-300 progress-pulse"
               style={{ width: `${uploadProgress}%` }} />
        </div>
      )}
    </div>
  );
}
