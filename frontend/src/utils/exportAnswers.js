// Keep account and event columns intact, even for repeated question labels.
export function appendFormAnswers(row, response) {
  const labels = new Map(response?.formId?.fields?.map(field => [field.id, field.label]));
  for (const { fieldId, value } of response?.answers || []) {
    const label = 'Form · ' + (labels.get(fieldId) || fieldId);
    let column = label;
    for (let suffix = 2; Object.hasOwn(row, column); suffix++) column = `${label} (${suffix})`;
    row[column] = Array.isArray(value) ? value.join(', ')
      : typeof value === 'object' ? JSON.stringify(value) : String(value);
  }
  return row;
}
