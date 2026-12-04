import { resolve } from 'node:path';

// Node may emit a passing file wrapper for a file with no registered tests.
// Such a wrapper has the filename as its name and is not an executed test.
export function isExecutedTest(event) {
  const { type, data } = event;
  return type === 'test:pass' && data.details?.type === 'test'
    && !data.skip && !data.todo && typeof data.file === 'string'
    && resolve(data.name) !== resolve(data.file);
}

export default async function* countTests(events) {
  let count = 0;
  for await (const event of events) if (isExecutedTest(event)) count++;
  yield `Executed tests: ${count}\n`;
}
