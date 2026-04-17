const ALLOWED_TYPES = ['text/plain', 'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const ALLOWED_EXTS  = ['.txt', '.pdf', '.docx'];
const MAX_MB        = 50;

export const validateFile = (file) => {
  if (!file) return 'Please select a file';

  const ext = '.' + file.name.split('.').pop().toLowerCase();
  if (!ALLOWED_EXTS.includes(ext)) {
    return `Unsupported file type. Please upload ${ALLOWED_EXTS.join(', ')}`;
  }

  if (file.size > MAX_MB * 1024 * 1024) {
    return `File too large. Maximum size is ${MAX_MB}MB`;
  }

  return null; // valid
};

export const validateEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : 'Enter a valid email';

export const validatePassword = (pw) =>
  pw && pw.length >= 6 ? null : 'Password must be at least 6 characters';
