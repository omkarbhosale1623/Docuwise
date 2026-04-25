import api from './api';

export const analysisService = {
  run:    (data)              => api.post('/analysis/run', data),
  batch:  (data)              => api.post('/analysis/batch', data),
  batchInsights: (data)       => api.post('/analysis/batch/insights', data),
  get:    (id)                => api.get(`/analysis/${id}`),
  list:   (params)            => api.get('/analysis', { params }),
  activity: ()                => api.get('/analysis/activity'),
  selectionAction: (analysisId, data) => api.post(`/analysis/${analysisId}/selection`, data),
  askQA:  (analysisId, question) => api.post(`/analysis/${analysisId}/qa`, { question }),
};
