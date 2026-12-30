import { execFileSync } from 'node:child_process';
execFileSync('git', ['init', '-q']);
run('simple-git-hooks', 'pre-commit', 'true');
