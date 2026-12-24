import assert from 'assert';
import { normalizeAiMarkdown } from '../../../../src/utils/markdownNormalizer.js';

console.log('Running Lunar Wolf AI Markdown Normalizer Test Suite...\n');

// 1. Headings:
// - `### 1. Market Trend`
// - `**1. Market Trend:**`
// - `1. Market Trend:`
const h1 = normalizeAiMarkdown('### 1. Market Trend');
assert.strictEqual(h1, '### 1. Market Trend', 'Test 1 failed: ### 1. Market Trend');
console.log('✔ Test 1: ### 1. Market Trend preserved');

const h2 = normalizeAiMarkdown('**1. Market Trend:**');
assert.strictEqual(h2, '### 1. Market Trend:', 'Test 2 failed: **1. Market Trend:**');
console.log('✔ Test 2: **1. Market Trend:** normalized to ### 1. Market Trend:');

const h3 = normalizeAiMarkdown('1. Market Trend:');
assert.strictEqual(h3, '### 1. Market Trend:', 'Test 3 failed: 1. Market Trend:');
console.log('✔ Test 3: 1. Market Trend: normalized to ### 1. Market Trend:');

// 2. Valid GFM tables
const validTable = '| Pattern | Reliability |\n| --- | --- |\n| Bearish Channel | High |';
const tableResult = normalizeAiMarkdown(validTable);
assert.strictEqual(tableResult, '| Pattern | Reliability |\n| --- | --- |\n| Bearish Channel | High |');
console.log('✔ Test 4: Valid GFM table preserved');

// 3. Tables with missing separator rows
const missingSep = '| Pattern | Reliability |\n| Bearish Channel | High |';
const missingSepResult = normalizeAiMarkdown(missingSep);
assert.ok(missingSepResult.includes('| --- | --- |'), 'Test 5 failed: Delimiter was not injected');
console.log('✔ Test 5: Table with missing separator row auto-injected delimiter');

// 4. Pipe-separated pseudo-tables
const pseudoTable = '- Pattern | Reliability | Status\n- Bearish Channel | High | Confirmed\n- Descending Triangle | Medium | Pending';
const pseudoResult = normalizeAiMarkdown(pseudoTable);
assert.ok(pseudoResult.includes('| Pattern | Reliability | Status |'), 'Test 6 failed: Header not converted');
assert.ok(pseudoResult.includes('| --- | --- | --- |'), 'Test 6 failed: Delimiter not inserted');
assert.ok(pseudoResult.includes('| Bearish Channel | High | Confirmed |'), 'Test 6 failed: Row 1 not converted');
console.log('✔ Test 6: Pipe-separated pseudo-tables converted to valid GFM table');

// 5. Nested bullet lists
const nestedList = '- Parent item\n * Child item\n   • Grandchild item';
const nestedResult = normalizeAiMarkdown(nestedList);
assert.strictEqual(nestedResult, '- Parent item\n  - Child item\n  - Grandchild item');
console.log('✔ Test 7: Nested bullet lists standardized');

// 6. Blank lines between table rows
const blankLineTable = '| Pattern | Reliability |\n| --- | --- |\n| Bearish Channel | High |\n\n| Descending Triangle | Medium |';
const blankResult = normalizeAiMarkdown(blankLineTable);
assert.strictEqual(blankResult, '| Pattern | Reliability |\n| --- | --- |\n| Bearish Channel | High |\n| Descending Triangle | Medium |');
console.log('✔ Test 8: Blank lines between table rows eliminated');

// 7. Code blocks containing Markdown syntax
const codeBlock = 'Here is code:\n```markdown\n### 1. Market Trend\n| Not | A | Table |\n- Not a list\n```\nAfter code.';
const codeResult = normalizeAiMarkdown(codeBlock);
assert.ok(codeResult.includes('```markdown\n### 1. Market Trend\n| Not | A | Table |\n- Not a list\n```'), 'Test 9 failed: Code block was modified');
console.log('✔ Test 9: Fenced code blocks protected from normalization');

// 8. URLs and financial values
const finValues = 'Price reached $3,760.50 on EUR/USD with a 1:2.5 risk/reward (gain of 54.2%). See https://example.com/analysis?pair=EURUSD&timeframe=1h';
const finResult = normalizeAiMarkdown(finValues);
assert.strictEqual(finResult, finValues);
console.log('✔ Test 10: URLs and financial values preserved');

// 9. Repeated normalization (Idempotence)
const complexDoc = `
**1. Market Trend:**
Recent hourly candles show downward momentum.

- Pattern | Reliability | Status
- Bearish Channel | High | Confirmed
- Descending Triangle | Medium | Pending

Key factors:
* Level 1
   • Sublevel A
      - Detail 1

See chart at https://tradingview.com/chart?symbol=XAUUSD for $3,760 target.

\`\`\`json
{ "heading": "### NOT A HEADING" }
\`\`\`
`.trim();

const run1 = normalizeAiMarkdown(complexDoc);
const run2 = normalizeAiMarkdown(run1);
const run3 = normalizeAiMarkdown(run2);
assert.strictEqual(run2, run1, 'Idempotence check 1 failed');
assert.strictEqual(run3, run1, 'Idempotence check 2 failed');
console.log('✔ Test 11: Idempotence verified across repeated normalization runs');

console.log('\nAll 11 tests passed successfully!');
