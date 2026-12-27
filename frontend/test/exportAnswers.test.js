import test from 'node:test';
import assert from 'node:assert/strict';
import { appendFormAnswers } from '../src/utils/exportAnswers.js';

test('repeated form labels preserve account data and each separate answer', () => {
  const fields = [{ id: 'one', label: 'Email' }, { id: 'two', label: 'Email' }];
  const answers = [
    { fieldId: 'one', value: 'first@example.org' },
    { fieldId: 'two', value: 'second@example.org' },
    { fieldId: 'skills', value: ['Art', 'Design'] },
  ];
  assert.deepEqual(appendFormAnswers({ Email: 'account@example.org' }, { formId: { fields }, answers }), {
    Email: 'account@example.org',
    'Form · Email': 'first@example.org',
    'Form · Email (2)': 'second@example.org',
    'Form · skills': 'Art, Design',
  });
});
