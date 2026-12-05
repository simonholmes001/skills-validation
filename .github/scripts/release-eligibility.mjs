import {appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const WORKFLOWS = ['ci.yaml', 'security-audit.yaml'];
const SHA = /^[a-f0-9]{40}$/;

export function validationState(sha, workflowRuns) {
  if (!SHA.test(sha) || !Array.isArray(workflowRuns) || workflowRuns.length !== WORKFLOWS.length
      || workflowRuns.some(runs => !Array.isArray(runs))) throw Error('Invalid validation evidence.');
  const pending = WORKFLOWS.filter((name, index) => {
    const latest = workflowRuns[index]
      .filter(run => run.head_sha === sha && run.head_branch === 'main' && run.event === 'push')
      .sort((a, b) => b.id - a.id)[0];
    return latest?.status !== 'completed' || latest.conclusion !== 'success';
  });
  return {ready: pending.length === 0, pending};
}

export async function checkValidation(repo, sha, token, request = fetch) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(repo) || !SHA.test(sha) || !token)
    throw Error('Repository, validated SHA and GitHub token are required.');
  const runs = [];
  for (const workflow of WORKFLOWS) {
    const url = `https://api.github.com/repos/${repo}/actions/workflows/${workflow}/runs?head_sha=${sha}&event=push&per_page=100`;
    const response = await request(url, {
      redirect: 'error', signal: AbortSignal.timeout(30000),
      headers: {Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json'},
    });
    if (!response.ok) throw Error(`Validation lookup failed: HTTP ${response.status}`);
    runs.push((await response.json()).workflow_runs);
  }
  return validationState(sha, runs);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const state = await checkValidation(process.env.GITHUB_REPOSITORY ?? '',
    process.env.VALIDATED_SHA ?? '', process.env.GH_TOKEN ?? '');
  if (!process.env.GITHUB_OUTPUT) throw Error('GITHUB_OUTPUT is required.');
  appendFileSync(process.env.GITHUB_OUTPUT, `ready=${state.ready}\n`);
  console.log(state.ready ? 'CI and Security Audit passed for this main commit.'
    : `No release: successful validation is missing for ${state.pending.join(', ')}. A later workflow completion will recheck.`);
}
