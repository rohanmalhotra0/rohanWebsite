import { useRef } from 'react';
import { useMinute } from './clock';
import { repoUrl, shortRepoName, timeAgo } from './githubActivity.js';
import useGitHubActivity from './useGitHubActivity';

function RepoLink({ repo }) {
  return (
    <a
      href={repoUrl(repo)}
      target="_blank"
      rel="noreferrer"
      className="link inline-flex min-h-11 items-center text-fg [overflow-wrap:anywhere]"
    >
      {shortRepoName(repo)}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export default function GitHubActivity() {
  const ref = useRef(null);
  const activity = useGitHubActivity(ref);
  const now = useMinute();

  return (
    <div ref={ref} className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
      {activity && now && (
        <>
          <span>Last push</span>
          <RepoLink repo={activity.repo} />
          <time dateTime={new Date(activity.pushedAt).toISOString()}>
            {timeAgo(activity.pushedAt, now)}
          </time>
          {activity.others.length > 0 && (
            <div className="flex w-full flex-wrap items-center gap-x-3">
              Also active in
              {activity.others.map((repo) => <RepoLink key={repo} repo={repo} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
