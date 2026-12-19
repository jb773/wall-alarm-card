// Run from the unpacked project. No shell interpolation or force pushes.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import './check.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const [action, owner, flag, ...rest] = process.argv.slice(2);
const { name, version } = JSON.parse(readFileSync('package.json'));
const repo = owner + '/' + name;
const tag = 'v' + version;
const asset = 'dist/' + name + '.js';
const files = [
  '.github',
  '.gitignore',
  '.gitattributes',
  'dist',
  'docs',
  'scripts',
  'tests',
  'README.md',
  'LICENSE',
  'CHANGELOG.md',
  'RELEASE.md',
  'hacs.json',
  'package.json',
  'package-lock.json',
];
const description =
  'Responsive Home Assistant alarm card with a visual editor, custom arm modes and masked keypad';
const read = (cmd, ...args) =>
  execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit' });
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
if (
  !['create', 'release'].includes(action) ||
  !owner ||
  !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(owner) ||
  !['--dry-run', '--publish'].includes(flag) ||
  rest.length
)
  stop(
    'Usage: node scripts/github.mjs create|release OWNER --dry-run|--publish',
  );
console.log(
  action === 'create'
    ? 'Create PUBLIC github.com/' + repo + ' and push main'
    : 'Publish ' + tag + ' to github.com/' + repo + ' with ' + asset,
);
if (!readFileSync('README.md', 'utf8').includes('https://github.com/' + repo + '/') ||
    !readFileSync('LICENSE', 'utf8').includes(' ' + owner + ' and Wall Alarm Card contributors'))
  stop('Check README links and LICENSE attribution for ' + owner + '.');
if (flag === '--dry-run') {
  console.log(
    'Local package and argument check only. No authentication, network or writes.',
  );
  process.exit(0);
}
if (process.env.GH_HOST && process.env.GH_HOST !== 'github.com')
  stop('Use github.com as GH_HOST.');
run('gh', 'auth', 'status', '--hostname', 'github.com');
if (action === 'create') {
  if (
    existsSync('.git') ||
    spawnSync('git', ['rev-parse', '--show-toplevel']).status === 0
  )
    stop(
      'Use a fresh unpacked folder outside any Git repository. For an existing repository see RELEASE.md.',
    );
  read('git', 'var', 'GIT_AUTHOR_IDENT');
  const user = read('gh', 'api', 'user', '--jq', '.login');
  if (user.toLowerCase() !== owner.toLowerCase())
    stop(
      'Signed in as ' +
        user +
        '. Use your personal login, or follow the manual steps.',
    );
  run('git', 'init', '-b', 'main');
  run('git', 'add', '--', ...files);
  run('git', 'commit', '-m', 'Release Wall Alarm Card ' + tag);
  run(
    'gh',
    'repo',
    'create',
    repo,
    '--public',
    '--description',
    description,
    '--source=.',
    '--remote=origin',
  );
  run(
    'gh',
    'repo',
    'edit',
    repo,
    '--add-topic',
    'home-assistant,hacs,lovelace,lovelace-custom-card,alarm-control-panel',
  );
  run('git', 'push', '-u', 'origin', 'main');
  console.log(
    'Check https://github.com/' +
      repo +
      '/actions before publishing a release.',
  );
} else {
  if (
    !existsSync('.git') ||
    read('git', 'branch', '--show-current') !== 'main' ||
    read('git', 'status', '--porcelain')
  )
    stop('Release from a clean main branch.');
  const remote = read('git', 'remote', 'get-url', 'origin')
    .replace(/\.git$/, '')
    .toLowerCase();
  if (
    !['https://github.com/', 'git@github.com:', 'ssh://git@github.com/'].some(
      (prefix) => remote === prefix + repo.toLowerCase(),
    )
  )
    stop('Check owner and origin URL.');
  const sha = read('git', 'rev-parse', 'HEAD');
  if (
    read('gh', 'api', 'repos/' + repo + '/commits/main', '--jq', '.sha') !== sha
  )
    stop('Push main first.');
  if (read('git', 'ls-remote', '--tags', 'origin', 'refs/tags/' + tag))
    stop('Tag already exists. Check Releases and any draft before continuing.');
  const checks = JSON.parse(
    read(
      'gh',
      'run',
      'list',
      '-R',
      repo,
      '--workflow',
      'validate.yml',
      '--commit',
      sha,
      '--branch',
      'main',
      '--json',
      'conclusion,status,url',
    ),
  );
  if (checks[0]?.conclusion !== 'success')
    stop(
      'Wait for successful validation on main. ' +
        (checks[0]?.url || 'Check Actions.'),
    );
  if (
    read('git', 'hash-object', '--no-filters', asset) !==
    read('git', 'rev-parse', 'HEAD:' + asset)
  )
    stop('Asset differs from Git. Restore LF line endings.');
  const notes = readFileSync('CHANGELOG.md', 'utf8')
    .replaceAll('\r', '')
    .split('## ' + version + '\n')[1]
    .split('\n## ')[0]
    .trim();
  if (!notes) stop('Write release notes first.');
  run(
    'gh',
    'release',
    'create',
    tag,
    asset,
    '-R',
    repo,
    '--target',
    sha,
    '--title',
    'Wall Alarm Card ' + tag,
    '--notes',
    notes,
  );
  run('gh', 'release', 'view', tag, '-R', repo, '--json', 'url,assets');
}
