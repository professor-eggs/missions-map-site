# 0010: Stricter deny rules and a wider ask list for agents

- Status: approved by Xavier on 2026-12-01 ("Stricter rules yes"; wider ask list "Yes")
- Files: `.claude/settings.json` (`permissions` and a `PreToolUse` hook),
  `.claude/hooks/block-hook-bypass.sh` and `.claude/hooks/split-commands.awk` and `.claude/hooks/unquote-script.awk` (new), `scripts/test-bypass-hook.sh` (new),
  `.github/workflows/ci.yml` (runs the test)
- Requested by: guardrails thread, 2026-12-01; raised by reviewers in every security round

## The change

**Stricter rules against skipping the hooks.** Before, the deny rules matched only the start of a
command, so `git push origin x --no-verify` or `env LEFTHOOK=0 git push` got through. Now:

1. A `PreToolUse` hook (`block-hook-bypass.sh`) checks every shell command with regexes. A small
   parser (`split-commands.awk`) splits it into simple commands at `&&`, `;`, `|`, subshells and
   newlines, outside quotes, so a message like `"feat(map): x"` stays whole. Heredoc bodies
   (`<<'EOF' ... EOF`) and `#` comments are skipped as data, so an apostrophe or a backtick in a commit message
   or PR body is not read as a quote or a command. Each command substitution (`$(...)`, quoted or
   not) is checked on its own, and the outer command keeps a placeholder,
   so `git push origin "$(git branch --show-current)" -f` is still one push. A command with an
   unclosed quote, substitution or heredoc is refused, and so is any backtick substitution
   (`` `cmd` ``; use `$(cmd)`), since bash ends it at the next backtick whatever the quoting.
   Shell syntax the parser does not model is refused rather than guessed at: a
   backslash-newline inside a word, a heredoc opened before a `$(` that spans its body, `${...}` with
   blanks, quotes, backslashes, braces, `(` or a substitution inside (`${x:-(none)}`), extended glob groups (`@(x)`, `?(x)`), the old
   `$[ ]` arithmetic, quotes inside `$(( ))`, heredoc delimiters containing `$`, and `case`
   inside a subshell within `$( )`, or `case` or `esac` inside `$( )` where it is not a command
   word (`echo esac` within a `case`).
   Quoted text stays one word, so `GIT_SSH_COMMAND="ssh -i key" git push -f` is still a push and
   `git commit -m "fix -n bug"` is not a `-n`. The
   quoted script of `bash -c '...'`, `sh -c "..."`, `su -c`, `flock <file> -c`, `script -c`,
   `npx -c`, `npm exec -c` (before the package name), `runuser -c`, `tmux`, `parallel ::: '...'`, `eval "..."`, `trap '...'` or `watch '...'` is split and checked the
   same way, with options read as bash reads them (`bash -euo pipefail -c`, `bash -euoc pipefail`,
   `npx -p pkg -c`).
   The hook then ignores quotes (the shell strips them before git sees the arguments), joins
   backslash-continued lines, and finds `git` as an unquoted word anywhere in a simple command,
   so it is found after any wrapper (`env`, `sudo`, `xargs`, `strace`, `find -exec`, ...), after
   global options such as `-C <path>` or `-c key=value`, under a full path like `/usr/bin/git`,
   and as the dashed binaries (`git-push`). The scripts given to `trap` and `script -c` are
   checked like `bash -c`. It refuses:
   - any abbreviation of `--no-verify` (git accepts `--no-veri`), and `git commit` with `-n`,
     alone or bundled, including an attached message (`-an`, `-nm x`, `-nm"feat: x"`);
   - force pushes: `-f` alone or bundled, `--for...` (`--force`, `--force-with-lease`), a
     `+refspec`, and `--m...` in `git push` or `--mirror` anywhere (it force-updates every branch);
   - `LEFTHOOK=` and every `LEFTHOOK_*` variable, `lefthook uninstall` (pinned or not), and
     removing the lefthook package (`npm uninstall lefthook`, `npm rm`, `pnpm remove`, ...), after
     which the installed hooks find no lefthook and pass;
   - `core.hooksPath` in any letter case (git config keys ignore case), and the routes that set
     config without naming it: every `GIT_CONFIG_*` variable, `HOME=` and `XDG_CONFIG_HOME=`
     (which swap in another user config; also set through `export`, `declare`, `read`,
     `printf -v`, `for` or `select`), and, as a `git config` or `-c` key, `include.path` and
     `includeIf`, git aliases (`alias.p "push -f"`), and `remote.<name>.push`/`.mirror`;
   - deleting, moving or writing from the shell (`rm`, `mv`, `dd of=`, `sed -i` and `sed --in-place` in any form, `perl -pi`, `yq -i`, `sponge`,
     redirects including `>|`, or `cp`/`ln`/`rsync` with the path as destination, also via `-t`
     or by naming the whole `.git`, `.claude` or `~/.config/git` directory as the destination)
     into `.git/hooks`, `.git/config`, the user and system git config (`/etc/gitconfig`), the
     lefthook config and the scripts its hooks run (`lefthook.yml`, `.lefthook/`,
     `scripts/verify-*`, `scripts/scan-*`, `scripts/find-lefthook-*`, `scripts/ci-local.sh`, and
     what local CI reads: `package.json`, `.github/workflows/`, `.actrc` and act's user config
     (`~/.actrc`, `~/.config/act/`); also `npm pkg set scripts`),
     lefthook local overrides, `.claude/hooks`, `.claude/settings.json` or
     `.claude/settings.local.json`, also when the path takes a detour
     (`.git/x/../hooks`, `.claude//hooks`); deleting or moving `.claude` itself, or copying a whole directory over
     `.lefthook` or `scripts`; writes to `~/.npmrc`; any `find` or `chmod` on those paths; and `cd` or
     `env -C` into `.git`, `.claude`, `~/.config`, `scripts`, `.lefthook` or `.github` (a relative
     path from there would hide the guarded file); and copying or moving into those directories,
     `.github/workflows`, `~/.config/act` or the home directory itself as the destination.

   If the hook fails (no `jq`, unreadable or empty input, or the script file is missing), it
   refuses the command rather than letting it through. Commands over 50,000 characters or with
   more than 500 parts or 20 `bash -c` scripts in total, or with one part over 10,000 characters,
   or with substitutions nested more than 64 deep, are refused too, so the check stays well under
   its 10 second timeout; as a backstop, a command that takes more than 4 seconds to check is
   refused, so a slow or busy machine fails closed too. Glob rules cannot express any
   of this, which is why it is a hook.

   Known gaps, accepted because this is a speed bump and branch protection is the backstop:
   - shell syntax built by hand to make the parser read a command differently from bash (Xavier
     decided on 2026-12-01 that such puzzles are out of scope): the hook aims at commands an agent
     might write while cutting a corner, and refuses the odd constructs it knows about, but a
     determined adversary can still find a reading it gets wrong (for example a `[[ $x =~ (a|#) ]]`
     regex, which it reads as a comment);
   - flags or `git` hidden in variables (`G=git; $G push -f`), ANSI-C quoting (`$'...'`), output
     of a command substitution (`git push $(printf -- -f)`), or
     paths computed at run time (`rm "$(git rev-parse --git-path hooks)/pre-push"`,
     `cp /tmp/lefthook-local.yml "$PWD"`), or flags or
     paths matched by a glob or a name pattern (`rm .git/hook*/pre-push`, `git push origin x -[f]`,
     `find . -name pre-push -delete`);
   - a script written to a file and then run (`bash /tmp/p.sh`), commands fed to a shell as a
     heredoc body, here-string or pipe (`bash <<EOF`, `bash <<<'...'`, `echo ... | sh`,
     `bash -c "$(cat <<EOF ...)"`), substitutions inside an unquoted heredoc body, or inline
     interpreter code (`node -e`, `python -c`): the hook sees only the call;
   - wrappers with unusual options before git (`env -S`, `sudo --user root`), a `bash -c` script
     inside another `bash -c` script, and brace or default expansion (`git push {-f,} origin x`,
     `git push ${u:--f}`);
   - archive tools, downloads and patches writing into these paths (`tar -xf x.tar -C .git`,
     `curl -o .git/hooks/pre-push`, `patch`, `awk -i inplace`);
   - deleting `node_modules` (`rm -rf node_modules`) before a push, which also leaves the hooks
     without lefthook; flags fed to git through stdin (`printf -- -f | xargs git push`);
   - git commands that never run hooks or that run their own shell strings (`git send-pack`,
     `git commit-tree` with `update-ref`, `git am`, `git rebase -x '...'`, `git bisect run`,
     `git submodule foreach`, `GIT_EDITOR=`/`GIT_PAGER=` and `core.editor` values);
   - the remote command of `ssh` (`ssh host 'git push -f'`);
   - copying a prepared directory into the repository root (`cp -r /tmp/scripts .`);
   - a fake `lefthook`, `act`, `docker` or `npm` put first on `PATH` (it needs a prepared file); removing lefthook in other
     ways (`npm prune --omit=dev`, `npm ci --omit=dev`); deleting with tools other than `rm`, `mv`,
     `unlink` and `truncate` (`npx rimraf .git/hooks`, `shred`); and restoring an older guarded file
     through git (`git checkout <rev> -- lefthook.yml`, `git restore --source=...`);
   - pushing from another clone without hooks (`git clone . /tmp/c`, then push from there), or
     writing commits and refs straight through the GitHub API (`gh api -X PUT .../contents/...`,
     `gh api .../git/refs -F force=true`), where no local hook runs;
   - a shell named only through a variable other than `$SHELL` (`S=bash; $S -c '...'`), `eval`
     nested inside `bash -c` or `eval`, and words split by `$IFS` (`git${IFS}push${IFS}-f`);
   - deleting a remote branch and pushing it again (`git push origin --delete x`, then
     `git push -u origin x`), which replaces its history like a force push (the hooks still run
     on the second push);
   - reaching the guarded paths through a symlink (`ln -s .git g`);
   - shell aliases (`alias p='git push -f'`, then `p`).

   False alarms, which must be rephrased (the error message suggests `git commit -F <file>`):
   push options or arguments that look like a force flag (`git push -of origin x`,
   `git push origin -- -f`); a path that climbs back with `..` inside `.git`, `.claude` or `.config`;
   the variables `SHELLOPTS`, `BASHOPTS`, `BASH_ENV` and `ENV`; any mention of `HOME=` or
   `XDG_CONFIG_HOME=`, even in an `echo "HOME=$HOME"`; shell writes to `package.json` (use the Edit
   tool or `npm install`), `rsync --exclude .git` or `--exclude .claude` as the last words, and `find` or `rm` naming `package.json` or `lefthook.yml`; a heredoc closed as `EOF)` inside `$( )` (put the `)` on its own line);
   a commit message or PR title that mentions `hooksPath`, `LEFTHOOK=`, `--no-verify` or
   `--mirror`; `git log --grep commit -n 3`; read-only commands that mention a guarded word
   (`grep -rn hooksPath scripts/`, `find .git -type f`, `find . -name .git -prune -o ...`,
   `git clone --mirror`);
   `HOME=/tmp npm test`; `git rm --cached .claude/hooks/x` and `git mv` of those paths; `grep` or `git log --grep` for the words `rm`, `mv`, `tee`, `find`, `chmod`, `dd` or
   `unlink` in those paths (`grep -n find .claude/hooks/x.sh`); read-only `find` on
   `.lefthook/` or `.claude`; copying files into `scripts/` from the shell (use the Write tool);
   copying `package.json`, `.npmrc`, `.actrc` or a lefthook file to a relative destination in a
   command that also has `cd`, `pushd` or `popd` (`cd /tmp/w && cp ~/repo/package.json .`; write
   the destination as an absolute path);
   `declare -n` namerefs; any mention of npm's `script-shell`; `CDPATH=`; a quoted or escaped
   shell name or `-c` (`'bash' -c`, `\eval`), which also catches a quoted search word that is a
   launcher name followed later by a `-c` option (`grep "eval" -rc src`; write `grep -rc eval src`); `git config --get-regexp '^alias\.'`;
   a PR body or commit message given inline (heredoc bodies included) that contains a word refused
   anywhere (`hooksPath`, `LEFTHOOK_...=`, `lefthook uninstall`, `GIT_CONFIG_...`, `HOME=`); and
   `cd` into `.git`, `.claude`, `~/.config`, `scripts`, `.lefthook` or `.github` (run
   `bash scripts/x.sh` from the root instead); `find` on `.github/workflows`; copying any file
   straight into the home directory (`cp x ~/`); and a subshell straight inside `$(`, as in
   `$((cd x && make) 2>&1)` (write `$( (cd x && make) 2>&1)` instead); any backtick
   substitution, including one inside a double-quoted commit message (``-m "fix `x`"`` runs `x`);
   a line ending in a backslash inside a heredoc whose delimiter is unquoted (quote it: `<<'EOF'`);
   copying into `.git` or `.claude` as a whole directory (`cp x .claude/`); and the shell syntax
   refused above, such as `"${x:-a b}"` (use a variable for the default) or
   `$(( "$end" - "$start" ))` (write `$((end - start))`). For a PR body, use
   `gh api -F body=@<file>`.

2. Glob deny rules are kept as a second layer for words that are refused anywhere in a command
   (`--no-veri`, `LEFTHOOK=`, `LEFTHOOK_`, `hooksPath` in three cases, `GIT_CONFIG_`). The old
   `git commit* -n*` and `git push* -f*` style globs are removed: the hook covers them more
   precisely, and a glob could refuse a chain such as `git commit -F m && git log -n 3`.
3. Agents cannot write or edit lefthook local override files (every name lefthook reads, including
   the `.lefthook-local` directory), `.claude/settings.local.json`, anything under `.git/`, or the
   user-level git config (`~/.gitconfig`, `~/.config/git/`), which could override all this.

**Wider ask list.** Agents must now ask before editing the files that run or define the rails:
`AGENTS.md`, `CLAUDE.md`, `package.json`, `wrangler.*`, every lefthook config name and the
`.lefthook/` scripts, `.claude/hooks/`, `.claude/agents/`, the adversarial-review skill,
`.gitignore`, `.gitattributes`, `.npmrc`, `.prettierignore` and `.editorconfig`, and nested lint,
format, TypeScript and Vitest configs at any depth (for Oxlint and Oxfmt every name they load:
`.oxlintrc.json`, `.oxlintrc.jsonc`, `oxlint.config.*`, `.oxfmtrc.json`, `.oxfmtrc.jsonc`,
`oxfmt.config.*`). (`knip.json`, `.actrc`, `.github/workflows/`,
`scripts/` and `.claude/settings.json` were already on the list.) This covers every config name
the tools actually read (lefthook reads `lefthook`, `.lefthook` and `.config/lefthook` and their
`-local` variants, in `.yml`, `.yaml`, `.json`, `.jsonc` or `.toml`; the commit check's wider pattern also matches names such as
`.lefthook-extra.yml` that no tool loads), plus a few more (all of `package.json`,
all of `scripts/`, every `wrangler.*`, and the `.jsonc` and `*.config.*` Oxlint and Oxfmt names,
which that commit check does not know yet; widening its pattern needs its own proposal). A change
to one list should be made to both.
Proposals themselves (`docs/config-changes/`) are on the list too, because the commit check accepts
a proposal file as the sign-off, so changing a proposal's Status line must go past a person.

`scripts/test-bypass-hook.sh` proves each bypass is refused and ordinary commands pass, in CI.

## Why

Every security review round listed these variants. The reviews of this change showed that glob
rules alone missed abbreviations, bundled flags and mixed-case config keys, so the hook was added;
the next round showed `git -C <path>`, quoted flags, aliases, included configs and edits under
`.git/` also got through, so the hook and deny list cover those as well.

## Before and after

|              | Before (current)                                          | After (proposed)                                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Deny         | Blocks hook-skipping flags only at the start of a command | Blocks them anywhere, abbreviated, bundled, quoted or in any case                                                                                                                                                                                                  |
| Ask          | Root tool configs, scripts, workflows, settings.json      | Every file that runs or defines the rails, at any depth                                                                                                                                                                                                            |
| What we gain |                                                           | The common and the less common rewordings are refused, with a test                                                                                                                                                                                                 |
| What we lose | Nothing                                                   | A harmless command that mentions one of these words (for example a commit message that names `hooksPath`, or `git log --grep commit -n 3`) is refused and must be rephrased or use `git commit -F <file>`; edits to AGENTS.md and package.json prompt for approval |

## Verdict

**Conditional, and better in this project.** Worse only for the rare harmless command that trips a
pattern, which an agent can rephrase. Still not a hard stop: an agent could, for example, write a
file with a shell redirect instead of the Edit tool. That is why branch protection on `main`
(turned on by Xavier, 2026-12-01) is the real backstop.

## Alternatives considered

- Glob deny rules only: cannot match abbreviations, bundled short flags or case-insensitive keys.
- Relying on branch protection alone: stops unreviewed code reaching `main`, but not an agent
  pushing an unreviewed branch or skipping the commit checks; the hook catches that earlier.
