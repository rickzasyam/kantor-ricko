import test from 'node:test';
import assert from 'node:assert/strict';
import { argumenPapan } from '../papan-cerita.mjs';

test('papan cerita: satu input per detik, panel bernomor urut, dijajarkan', () => {
  const a = argumenPapan('v.mp4', [1.5, 12], 'o.png');
  assert.deepEqual(a.filter((x, i) => a[i - 1] === '-ss'), ['1.5', '12']);
  const graf = a[a.indexOf('-filter_complex') + 1];
  assert.match(graf, /text='1'.*\[p0\];.*text='2'.*\[p1\];\[p0\]\[p1\]hstack=inputs=2\[out\]/);
  assert.match(argumenPapan('v.mp4', [3], 'o.png').join(' '), /\[p0\]null\[out\]/);
});
