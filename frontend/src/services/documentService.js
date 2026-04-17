import api from './api';

export const documentService = {
  upload: (file, onProgress) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/documents/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
  },
  list:   (params) => api.get('/documents', { params }),
  get:    (id)     => api.get(`/documents/${id}`),
  updateCollaborators: (id, collaborators) => api.patch(`/documents/${id}/collaborators`, { collaborators }),
  delete: (id)     => api.delete(`/documents/${id}`),
};
