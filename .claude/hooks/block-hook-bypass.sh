#!/usr/bin/env bash
# PreToolUse hook for Bash (proposal 0010). Refuses commands that would skip or switch off the git
# hooks, or force-push. Glob deny rules in settings.json cannot express flag abbreviations,
# bundled short flags or case-insensitive git config keys, so this hook matches with regexes.
# It is a speed bump against shortcuts, not a security boundary; branch protection on main is.
# Exit 2 blocks the command and shows the reason to the agent. Any other failure also exits 2, so
# the hook fails closed (Claude Code runs the command on any other non-zero exit).
# No set -u: an unbound variable would exit 127 without running the ERR trap, failing open.
# set -E: the ERR trap also fires inside functions.
set -E -o pipefail
# Byte-wise matching and counting: fast and the same in every locale.
export LC_ALL=C
# The time budget (see check_budget) counts from here.
start_us=${EPOCHREALTIME/./}

block() {
  echo "Blocked by the guardrails: $1. Fix the cause instead (AGENTS.md, 'The rails')." >&2
  echo "If this is a false alarm (for example a commit message that names hooksPath), use git commit -F <file>." >&2
  exit 2
}
trap 'block "the bypass hook failed, so the command is refused"' ERR

command -v jq >/dev/null || block "jq is missing, so the bypass hook cannot check commands"
input=$(cat) || block "the hook input could not be read"
[[ -n "$input" ]] || block "the hook input was empty"
raw=$(jq -er '.tool_input.command | strings' <<<"$input") || block "the hook input could not be read"
# The directory the command starts in (the Bash tool's cd carries over between calls).
start_dir=$(jq -r '.cwd // empty | strings' <<<"$input" 2>/dev/null) || start_dir=""
[[ "$start_dir" == /* ]] || start_dir=$PWD
# A cd, pushd or popd anywhere in the command (subshells and bash -c scripts included).
moves_dir=0
[[ "$raw" =~ (^|[^A-Za-z0-9_.-])(cd|pushd|popd)([[:space:]\;\&\|\)]|$) ]] && moves_dir=1
[[ -z "$raw" ]] && exit 0
# Splitting is character by character, so very long commands would take seconds; refuse them
# rather than risk the 10 second timeout, after which Claude Code runs the command unchecked.
((${#raw} > 50000)) && block "the command is too long to check (over 50,000 characters); write it to a file"
# The shell joins backslash-continued lines and removes quotes and backslashes before git sees its
# arguments, so match the command the same way.
joined=${raw//$'\\\n'/}
command=${joined//[\"\'\\]/}

shopt -s nocasematch
# Any abbreviation git accepts for --no-verify (--no-veri is the shortest unambiguous one).
[[ "$command" =~ --no-veri ]] && block "--no-verify skips the hooks"
# Lefthook's own switches (LEFTHOOK=0, LEFTHOOK_EXCLUDE, ...) and removing the installed hooks.
[[ "$command" =~ lefthook(_[a-z_]+)?(\+|:)?= ]] && block "LEFTHOOK variables can skip hooks"
[[ "$command" =~ lefthook(@[^[:space:]]*|/[^[:space:]]*)?([[:space:]]+-[^[:space:]]+)*[[:space:]]+uninstall ]] && block "uninstalling lefthook removes the hooks"
# Git config keys are case-insensitive. Also the routes that set config without naming the key:
# GIT_CONFIG_* variables, included config files, aliases and remote push/mirror settings.
[[ "$command" =~ hookspath ]] && block "core.hooksPath bypasses the installed hooks"
[[ "$command" =~ GIT_CONFIG_(PARAMETERS|COUNT|KEY_|GLOBAL|SYSTEM|NOSYSTEM) ]] && block "GIT_CONFIG_* can set core.hooksPath"
[[ "$command" =~ --mirror ]] && block "mirror pushes force-update every branch"
# The shell npm runs scripts with (npm run ci:local in the pre-push hook).
[[ "$command" =~ (npm_config_script_shell|script-shell) ]] && block "changing npm's script shell can skip local CI"
shopt -u nocasematch

# Pointing git at another user-level config (a .gitconfig written elsewhere) has the same effect as
# core.hooksPath. Case-sensitive, so a lower-case home= variable passes.
[[ "$command" =~ (^|[^A-Za-z0-9_])(HOME|XDG_CONFIG_HOME)(\+|:)?= ]] && block "changing HOME or XDG_CONFIG_HOME swaps in another git config"
[[ "$command" =~ (^|[^A-Za-z0-9_])CDPATH\+?= ]] && block "CDPATH can reach .git/hooks without naming it"
# Shell start-up settings that the hooks' bash scripts inherit (SHELLOPTS=noexec runs nothing).
[[ "$command" =~ (^|[^A-Za-z0-9_])(SHELLOPTS|BASHOPTS|BASH_ENV|ENV)(\+|:)?= ]] &&
  block "SHELLOPTS, BASHOPTS, BASH_ENV and ENV change how the hook scripts run"

# Check each simple command on its own, so a flag of a later command (git log -n 3) does not count.
# git as an unquoted word anywhere in the segment (so after wrappers such as env, sudo, time,
# xargs, bash -c and eval too), under a full path, or as a dashed binary (git-push, git-commit),
# but not after = . So "git push" inside a gh api -f body="..." field is not a git command.
redirect='[0-9]*(<|>|>>|>&|<&|&>|>\|)[[:space:]]*[^[:space:]]+'
# Words that may come before git: redirections, a substitution placeholder, assignments, wrapper
# commands (also by full path) and their options, option values and durations, shell keywords.
wrapper="(${redirect}|SUB|[A-Za-z_][A-Za-z0-9_]*\+?=[^[:space:]]*|([^[:space:]]*/)?(env|time|sudo|command|nohup|exec|eval|builtin|setsid|stdbuf|ionice|nice|xargs|timeout|coproc|watch|doas|npx|[a-z]*sh)|npm[[:space:]]+exec|flock[[:space:]]+[^[:space:]]+|function[[:space:]]+[^[:space:]]+|if|then|else|elif|do|while|until|!|\{|-[skIiEdLnPug][[:space:]]+[^[:space:]]+|[0-9.]+[a-z]?|-[^[:space:]]+)"
# export, declare, read, printf -v, for or select naming one of the variables that switch off the hooks.
set_env="^[[:space:]]*(${wrapper}[[:space:]]+)*(export|declare|typeset|readonly|local|read|printf|for|select)[[:space:]]+([^[:space:]]+[[:space:]]+)*(LEFTHOOK[A-Z_]*|HOME|XDG_CONFIG_HOME|GIT_CONFIG_[A-Z_]*)([[:space:]=]|$)"
# A nameref (declare -n x=LEFTHOOK) sets a variable without naming it where the checks look.
nameref="^[[:space:]]*(${wrapper}[[:space:]]+)*(declare|typeset|local)[[:space:]]+(-[^[:space:]]*[[:space:]]+)*-[a-zA-Z]*n"
git_word="(^|[[:space:]/])git([[:space:]](.*[[:space:]])?|-)"
# -n alone or bundled after flags that take no value (-an, -qnm"feat: x", -anF/tmp/msg). A value
# flag before n (-mnote, -uno) is its value, not -n.
commit_n="${git_word}commit([[:space:]].*)?[[:space:]]-[apqvsezio]*n"
# -f alone or bundled, --for... (--force, --force-with-lease), --m... (--mirror) or a +refspec.
push_force="${git_word}push([[:space:]].*)?[[:space:]](-[a-zA-Z0-9]*f[a-zA-Z0-9]*([[:space:]<>&]|$)|--for|--m|\+)"
# Config keys that set config without naming core.hooksPath: included files, aliases, remote
# push and mirror settings. Only as a git config or -c key, so grep "include." and paths like
# src/alias.ts still pass.
config_key="${git_word}(.*[[:space:]])?(config[[:space:]].*|-c[[:space:]]*|--config-env[=[:space:]])(include(if)?\.|alias\.|remote\.[^[:space:]]+\.(push|mirror)([[:space:]=]|$))"
# Deleting, moving or writing into the files that run or switch off the hooks: the installed git
# hooks and config, the user's git config, lefthook local overrides, this hook, and Claude's local
# settings. find and chmod count on any use of these paths, and so does cd into them. cp, ln, rsync and
# install count only when the path is the destination (the last argument).
# Paths matched as a prefix of a word (.git/hooks/pre-push, .lefthook/pre-push/gate.sh), grouped
# by what they protect, and exact names that must end the word (package.json, not package.json.bak).
detour='(\./+|[^/[:space:]]+/+\.\./+)*'
hook_paths="\.git/+${detour}(hooks|config)|\.claude/+${detour}(hooks|settings(\.local)?\.json)"
git_config_paths="\.gitconfig|/etc/+gitconfig|\.config/+${detour}git/"
lefthook_paths='\.lefthook|lefthook-local|scripts/+(verify-|scan-|find-lefthook|ci-local)'
ci_paths='\.npmrc|\.config/+act/|\.github/+workflows/|\.actrc'
git_path_open="${hook_paths}|${git_config_paths}|${lefthook_paths}|${ci_paths}"
git_path_exact='package\.json|lefthook\.ya?ml|\.claude/*'
git_path="(${git_path_open}|(${git_path_exact})([[:space:]]|$))"
# sed, perl and yq also take the in-place flag after the file (sed 's/x/y/' .git/hooks/pre-push -i).
# The flag: -i, also bundled (-Ei, but perl -M and -I take a value, so they end the bundle), or
# --in-place, --inplace and their abbreviations (sed --i); yq --indent and --input-format are not.
in_place_flag='(-[a-hj-zA-HJ-LN-Z0-9]*i[^[:space:]]*|--i(n(-?(p(l(a(c(e)?)?)?)?)?)?)?(=[^[:space:]]*)?)'
in_place_after="(^|[[:space:]/])(sed|perl|yq)[[:space:]].*${git_path}(.*[[:space:]])?${in_place_flag}([[:space:]]|$)"
git_internals="((^|[[:space:]/])(rm|mv|tee|sponge|truncate|unlink|chmod|find|dd|(sed|perl|yq)[[:space:]](.*[[:space:]])?${in_place_flag})[[:space:]].*|>&?\|?[[:space:]]*[^[:space:]]*|of=[^[:space:]]*)${git_path}"
cd_into='(^|[[:space:]/])(cd[[:space:]]+|pushd[[:space:]]+|env[[:space:]](.*[[:space:]])?(-C[[:space:]]*|--chdir[=[:space:]][[:space:]]*))(-[^[:space:]]*[[:space:]]+)*([^[:space:]]*/)?(\.git|\.claude|\.config(/+git)?|scripts|\.lefthook|\.github)(/[^[:space:]]*)?([[:space:]]|$)'
# Trailing redirections (2>&1, >/dev/null) and options (--force) after the destination are allowed.
trailing='([[:space:]]+([0-9]*[<>&]+[[:space:]]*[^[:space:]]+|-[^[:space:]]*))*[[:space:]]*$'
git_copy_into="(^|[[:space:]/])(cp|ln|install|rsync)[[:space:]].*[[:space:]][^[:space:]]*((${git_path_open})[^[:space:]]*|${git_path_exact})${trailing}"
copy_t_option='(^|[[:space:]/])(cp|ln|install)[[:space:]](.*[[:space:]])?(-[a-zA-Z]*t|--target-directory)'
# The destination given first with -t (also bundled, -vt) or --target-directory.
git_copy_target="(^|[[:space:]/])(cp|mv|ln|install)[[:space:]](.*[[:space:]])?(-[a-zA-Z]*t[[:space:]]*|--target-directory[=[:space:]][[:space:]]*)[^[:space:]]*${git_path}"
# git stash push is not a push, unless stash is only the value of -C or --git-dir (git -C stash push).
git_stash_push="^[[:space:]]*(${wrapper}[[:space:]]+)*([^[:space:]]*/)?git([[:space:]]+(-[Cc]|--git-dir|--work-tree|--namespace|--attr-source)[[:space:]]+[^[:space:]]+|[[:space:]]+-[^[:space:]<>&|]+)*[[:space:]]+stash[[:space:]]+push"
stash_as_value='(-[Cc]|--git-dir|--work-tree|--namespace|--attr-source)[[:space:]]+stash[[:space:]]+push'
# A whole guarded directory as the destination (cp -r /tmp/hooks .git, rsync -a x/ .claude/).
git_dir_into="(^|[[:space:]/])(cp|mv|ln|install|rsync)[[:space:]].*[[:space:]](([^[:space:]]*/)?(\.git|\.claude|\.lefthook|scripts|\.github/+workflows|\.config(/+(git|act))?)|~|\\\$\{?HOME\}?)/*${trailing}"
# find and chmod on the .git directory itself (find .git -name pre-push -delete).
git_dir_walk='(^|[[:space:]/])(find|chmod)[[:space:]](.*[[:space:]])?[^[:space:]]*\.(git|claude|github/+workflows)/*([[:space:]]|$)'

# Split into simple commands outside quotes, with each command substitution checked on its own
# and kept as a placeholder in the outer command (see split-commands.awk). Control characters
# other than tab and newline become _ first (word characters, as bash treats them), since awk
# would treat some as record breaks.
splitter="$(dirname "$0")/split-commands.awk"
split_commands() {
  local printable
  printable=$(tr '\001-\010\013-\037' '_' <<<"$1") || block "the command could not be read"
  awk -f "$splitter" <<<"$printable" || block "the command could not be split"
}

# Commands that run a script given as an argument: bash -c '...', sh -c, su -c, flock <file> -c,
# script -c, npx -c and npm exec -c (unquote-script.awk finds the script after -c, reading options
# as bash does), and eval, trap, watch, tmux and parallel (all their words are the script).
launcher='(eval|trap|watch|tmux|parallel|script|(rba|ba|da|z|lk|mk|pdk|k|c|tc|a|fi|y|bu)?sh|busybox|\$(SHELL|\{SHELL(:?[-=][^}[:space:]]*)?\})|su|runuser|flock|npx|npm[[:space:]]+(exec|x))'
shell_c="(^|[[:space:]/])${launcher}[[:space:]]+"
# The same with a -c word, to refuse a quoted or escaped name or flag ('bash' -c, bash '-c', \eval).
plain_launch="(^[[:space:]]*(${wrapper}[[:space:]]+)*(eval|trap|watch)[[:space:]]|(^|[[:space:]/])${launcher}[[:space:]](.*[[:space:]])?(-[A-Za-z]*c[A-Za-z]*|--command|--call)([[:space:]=]|$))"

# Replaces each word that is a path under /tmp/ (also after a redirection, 2>/tmp/x) with TMP,
# unless it climbs back out with .. .
set_aside_tmp() {
  local word out="" words
  read -ra words <<<"$1"
  for word in "${words[@]}"; do
    [[ "$word" =~ ^([0-9]*[<>]+[&|]?)?/tmp/[^\<\>]*$ && "$word" != *..* ]] && word="${BASH_REMATCH[1]}TMP"
    out+="$word "
  done
  printf '%s' "$out"
}

# A file with a guarded name (lefthook-local.yml, package.json, .npmrc) copied, moved or linked
# into the repository root, where lefthook, npm and act read it: cp /tmp/lefthook-local.yml .
guarded_name='(^|/)(\.?lefthook[^/]*|package\.json|\.npmrc|\.actrc|\.gitconfig)$'
redirect_alone='[<>][&|]?$'
copy_cmd='(^|[[:space:]/])(cp|mv|ln|install|rsync)[[:space:]]+'
repo_root=$(cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null && pwd -P) || repo_root=$PWD
copy_into_root() {
  local segment=$1 tool word words k dest="" target="" named=0 operands=0
  [[ "$segment" =~ $copy_cmd ]] || return 1
  tool=${BASH_REMATCH[2]}
  read -ra words <<<"${segment#*"${BASH_REMATCH[0]}"}"
  for ((k = 0; k < ${#words[@]}; k++)); do
    word=${words[k]}
    case "$word" in
      # A redirection; one with no file joined (> x) also skips the next word.
      [0-9]*[\<\>]* | [\<\>]*) [[ "$word" =~ $redirect_alone ]] && k=$((k + 1)); continue ;;
      --target-directory=*) target=${word#*=}; continue ;;
      --target-directory) target=${words[k + 1]}; k=$((k + 1)); continue ;;
      --*) continue ;;
      -*t?*)
        # The directory joined to the option (cp -t. x).
        [[ "$tool" != rsync ]] && target=${word#*t}
        continue ;;
      -*t)
        # rsync -t keeps times; for cp, mv, ln and install it names the destination directory.
        [[ "$tool" != rsync ]] && { target=${words[k + 1]}; k=$((k + 1)); }
        continue ;;
      -*) continue ;;
    esac
    [[ "$word" =~ $guarded_name ]] && named=1
    operands=$((operands + 1))
    dest=$word
  done
  ((named)) || return 1
  [[ -n "$target" ]] && dest=$target
  # ln with one operand links into the current directory (ln -s /tmp/x/lefthook-local.yml).
  [[ "$tool" == ln && -z "$target" && $operands == 1 ]] && dest=.
  [[ "$dest" == /tmp/* && "$dest" != *..* ]] && return 1
  [[ "$dest" == "~" || "$dest" == "~/"* ]] && dest=$HOME${dest#\~}
  # A relative destination is read from the starting directory. After a cd anywhere in the
  # command the hook cannot tell where it points, so it refuses rather than guess.
  if [[ "$dest" != /* ]]; then
    ((moves_dir)) && block "copying package.json, .npmrc, .actrc or a lefthook file to a relative path in a command with cd is refused; write the destination as an absolute path"
    dest=$start_dir/$dest
  fi
  [[ "$(realpath -m -- "$dest" 2>/dev/null)" == "$repo_root" ]]
}

check_segment() {
  local segment=$1
  check_budget
  # A path that climbs back out with .. after a guarded directory (.git/refs/heads/../../hooks).
  [[ "$segment" =~ (\.git|\.claude|\.config|\.lefthook)/([^[:space:]]*/)?\.\./ ]] &&
    block "paths that climb back with .. inside .git, .claude or .config are refused; write the plain path"
  [[ "$segment" =~ $nameref ]] && block "namerefs (declare -n) can set the hook variables unseen"
  [[ "$segment" =~ $set_env ]] && block "setting LEFTHOOK, HOME, XDG_CONFIG_HOME or GIT_CONFIG_* can skip hooks"
  [[ "$segment" =~ $commit_n ]] && block "git commit -n skips the pre-commit hook"
  [[ "$segment" =~ $push_force && ( ! "$segment" =~ $git_stash_push || "$segment" =~ $stash_as_value ) ]] && block "force pushes are not allowed"
  # Paths are checked with scratch copies under /tmp/ set aside (cp package.json /tmp/x.json).
  local paths
  paths=$(set_aside_tmp "$segment")
  [[ "$paths" =~ $git_internals ]] && block "this changes a file that runs or configures the git hooks or local CI"
  [[ "$paths" =~ $in_place_after ]] && block "this changes a file that runs or configures the git hooks or local CI"
  # cp -t /tmp/p package.json copies out of the repository (git_copy_target checks the -t value).
  [[ "$paths" =~ $git_copy_into && ! "$paths" =~ $copy_t_option ]] && block "this changes a file that runs or configures the git hooks or local CI"
  [[ "$paths" =~ $git_dir_into ]] && block "this changes a file that runs or configures the git hooks or local CI"
  [[ "$paths" =~ $git_copy_target ]] && block "this changes a file that runs or configures the git hooks or local CI"
  [[ "$paths" =~ $git_dir_walk ]] && block "this changes a file that runs or configures the git hooks or local CI"
  copy_into_root "$segment" && block "this changes a file that runs or configures the git hooks or local CI"
  [[ "$segment" =~ $cd_into ]] && block "working inside .git or .claude/hooks hides which files a command changes"
  shopt -s nocasematch
  [[ "$segment" =~ $config_key ]] && block "git aliases, included configs and remote push settings can skip hooks or force pushes"
  # Removing the lefthook package (npm accepts abbreviations: npm uninst): the installed hooks then
  # find no lefthook and pass. Changing package.json scripts switches off local CI.
  [[ "$segment" =~ (npm|pnpm|yarn|bun)[[:space:]]+(un[a-z]*|rem[a-z]*|rm|r)[[:space:]](.*[[:space:]])?(@[^[:space:]]*/)?lefthook([@[:space:]]|$) ]] &&
    block "removing the lefthook package switches off the hooks"
  [[ "$segment" =~ npm[[:space:]]+(pkg[[:space:]]+(set|delete)[[:space:]].*scripts|set-script) ]] &&
    block "changing package.json scripts can switch off local CI"
  shopt -u nocasematch
  return 0
}

# Each part costs several regex matches, and each bash -c script a fresh split. Past these totals
# (counted across the whole command, scripts included) the hook could hit its 10 second timeout.
# The time budget backs them up on a slow or busy machine: past 4 seconds the command is refused.
max_parts=500
max_scripts=20
max_script_chars=50000
budget_us=4000000
parts=0
scripts=0
script_chars=0
check_budget() {
  ((${EPOCHREALTIME/./} - start_us > budget_us)) &&
    block "the command took too long to check (over 4 seconds); write it to a script file"
  return 0
}

unquoter="$(dirname "$0")/unquote-script.awk"

# Checks each simple command; at depth 0, also splits and checks a bash -c or eval script.
check_command_line() {
  local segments segment unquoted rest name inner mode depth=$2
  segments=$(split_commands "$1") || exit 2
  while IFS= read -r segment; do
    parts=$((parts + 1))
    check_budget
    ((parts > max_parts)) && block "the command has too many parts to check (over $max_parts); write it to a script file"
    [[ "$segment" == "@@backtick@@" ]] && block "backtick substitution is not checked; use \$( ) instead"
    [[ "$segment" == "@@unbalanced@@" ]] && block "the command has an unclosed quote or substitution, or shell syntax the hook does not check (see proposal 0010)"
    # Some regexes are quadratic in the length of one part; keep every part short enough.
    ((${#segment} > 10000)) && block "one part of the command is too long to check (over 10,000 characters)"
    if ((depth == 0)); then
      unquoted=${segment//[\"\'\\]/}
      [[ "$unquoted" =~ $plain_launch && ! "$segment" =~ $plain_launch ]] &&
        block "a quoted or escaped shell name or -c hides the script from the check; write it plainly"
      # Every launcher in the part, in order (sudo -u x bash -c '...', ssh h bash -c '...').
      rest=$segment
      while [[ "$rest" =~ $shell_c ]]; do
        scripts=$((scripts + 1))
        ((scripts > max_scripts)) && block "the command has too many bash -c or eval scripts to check (over $max_scripts)"
        name=${BASH_REMATCH[2]}
        rest=${rest#*"${BASH_REMATCH[0]}"}
        case "$name" in
          eval | trap | watch | tmux | parallel) mode=eval ;;
          *sh | busybox | \$*) mode=shell ;;
          npx | npm*) mode=npx ;;
          *) mode=other ;;
        esac
        inner=$(awk -v mode="$mode" -f "$unquoter" <<<"$rest") || block "the bash -c or eval script could not be read"
        inner=${inner//$'\037'/ }
        inner=${inner//$'\036'/$'\n'}
        inner=${inner//$'\035'/>}
        inner=${inner//$'\034'/<}
        # parallel ::: "git push -f": the ::: separators are not part of the commands.
        [[ "$name" == parallel ]] && inner=${inner//:::/ }
        script_chars=$((script_chars + ${#inner}))
        ((script_chars > max_script_chars)) && block "the bash -c or eval scripts are too long to check in total (over $max_script_chars characters)"
        check_budget
        check_command_line "$inner" 1
      done
    fi
    segment=${segment//[\"\'\\]/}
    check_segment "$segment"
    # find -exec runs its own command.
    if [[ "$segment" =~ [[:space:]]-(exec|execdir|ok|okdir)[[:space:]]+(.*) ]]; then
      parts=$((parts + 1))
      check_segment "${BASH_REMATCH[2]}"
    fi
  done <<<"$segments"
  return 0
}


check_command_line "$raw" 0
exit 0
