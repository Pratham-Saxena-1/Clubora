export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_GALLERY_FILES = 10;

export function validateDynamicForm(form, answers) {
  const errors = {};
  let firstMessage = '';

  for (const field of form?.fields || []) {
    if (!field.required) continue;
    const val = answers?.[field.id];

    if (field.type === 'checkboxes') {
      if (!Array.isArray(val) || val.length === 0) {
        const msg = `Please select at least one option for "${field.label}".`;
        errors[field.id] = msg;
        if (!firstMessage) firstMessage = msg;
      }
      continue;
    }

    if (field.type === 'file_upload') {
      if (!(val instanceof File) && !String(val ?? '').trim()) {
        const msg = `Please upload a file for "${field.label}".`;
        errors[field.id] = msg;
        if (!firstMessage) firstMessage = msg;
      } else if (val instanceof File && val.size > MAX_UPLOAD_BYTES) {
        const msg = `"${field.label}" exceeds the 5 MB file size limit.`;
        errors[field.id] = msg;
        if (!firstMessage) firstMessage = msg;
      }
      continue;
    }

    if (val === undefined || val === null || String(val).trim() === '') {
      const msg = `"${field.label}" is required.`;
      errors[field.id] = msg;
      if (!firstMessage) firstMessage = msg;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, firstMessage };
}

export function buildDynamicFormData({
  answers = {},
  contextType,
  contextId,
  formId,
  paymentScreenshotFile,
}) {
  const formData = new FormData();
  const formattedAnswers = [];

  Object.keys(answers).forEach(fieldId => {
    const val = answers[fieldId];
    if (val instanceof File) {
      formData.append(`file_${fieldId}`, val);
      formattedAnswers.push({ fieldId, value: val.name });
    } else if (val !== undefined) {
      formattedAnswers.push({ fieldId, value: val });
    }
  });

  if (paymentScreenshotFile instanceof File) {
    formData.append('paymentScreenshot', paymentScreenshotFile);
  }

  if (contextType) formData.append('contextType', contextType);
  if (contextId) formData.append('contextId', contextId);
  if (formId) formData.append('formId', formId);
  formData.append('answers', JSON.stringify(formattedAnswers));

  return formData;
}
