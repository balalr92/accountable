# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. The review's findings live in `docs/changes/<branch name>/review.md`, so they survive a cleared conversation. If that file is missing, look at `docs/STATUS.md` and the branch's commits, and say plainly that no findings were on record.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. A mistake seen once only gets a line in `docs/STATUS.md`.
3. Remove anything out of date: search `docs/STATUS.md` for "known and not fixed", "still to do" and "no code yet", and drop or update what the change has since resolved. Check that the commands in STATUS's How to run it table still match `package.json` and the seed's options.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
