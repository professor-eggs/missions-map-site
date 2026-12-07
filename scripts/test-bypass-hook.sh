#!/usr/bin/env bash
# Proves the PreToolUse hook (.claude/hooks/block-hook-bypass.sh) refuses hook-skipping and
# force-push commands, including abbreviations, bundled flags and mixed case, and lets ordinary
# commands through. Bypass samples are assembled at run time so this file is not itself flagged.
set -euo pipefail

# The hook treats CLAUDE_PROJECT_DIR as the repository root (cp /tmp/lefthook-local.yml <root>).
export CLAUDE_PROJECT_DIR
CLAUDE_PROJECT_DIR=$(git rev-parse --show-toplevel)
hook="$CLAUDE_PROJECT_DIR/.claude/hooks/block-hook-bypass.sh"
failures=0

# Claude Code blocks a command only on exit 2 and runs it on any other exit, so a block sample must
# exit exactly 2 and a pass sample exactly 0 (a crash would otherwise count as a block).
run_hook() {
  local rc=0
  bash "$hook" >/dev/null 2>&1 || rc=$?
  echo "$rc"
}

check() {
  local want=$1 command=$2 rc expected=0
  [[ "$want" == block ]] && expected=2
  rc=$(jq -n --arg c "$command" '{tool_input:{command:$c}}' | run_hook)
  if [[ "$rc" != "$expected" ]]; then
    echo "FAIL: expected $want (exit $expected), got exit $rc for: $command" >&2
    failures=$((failures + 1))
  fi
}

nv="--no-""veri"
lh="LEFT""HOOK"
hp="hooks""path"
for command in \
  "git commit -m x ${nv}" "git push origin b ${nv}fy" "git commit -am x -""n" "git commit -""nm x" \
  "git -c core.${hp}=/dev/null push" "git config core.${hp^^} /tmp/e" "env ${lh}=0 git push" \
  "${lh}_EXCLUDE=gate.sh git push" "GIT_CONFIG_""PARAMETERS=x git push" "git push -u""f origin x" \
  "git push --for""c origin x" "git push origin +""feat" "git push --force""-with-lease" \
  "git -C . commit -""n -m x" "git -c a=b commit -""n" "git -C /repo push -""f" \
  "/usr/bin/git commit -""n -m x" "(git commit -""n -m x)" "echo \$(git push -""f)" \
  "git commit -m x \"-""n\"" "git push \"-""f\" origin x" "git push origin '+""feat'" \
  "git push --mi""rror origin" "git push --mi origin" "git config remote.origin.pu""sh +HEAD:x" \
  "git config ali""as.p 'push -f'" "git -c ali""as.c=commit c" "git config incl""ude.path /tmp/g" \
  "git config --global incl""udeIf.gitdir:/x.path /tmp/g" "npx ${lh,,} un""install" \
  "rm .git/hoo""ks/pre-push" "echo x > .git/hoo""ks/pre-commit" "sed -i s/a/b/ .git/con""fig" \
  "git push origin x \\"$'\n'"  -""f" "git commit -m x \\"$'\n'"  -""n" "git push --""m origin" \
  "git-push -""f origin x" "find .git/hoo""ks -delete" "cp /tmp/h .git/hoo""ks/pre-push" \
  "git commit -""nm\"feat: x\"" "git commit -""nm1" "git commit -a""nF/tmp/msg" \
  "echo x > ${lh,,}-local.yml" "rm .claude/hoo""ks/block-hook-bypass.sh" \
  "echo {} > .claude/settings.lo""cal.json" "git -C . commit -m \"feat(map): x\" -""n" \
  "git commit -m \"a; b\" -""n" "cd /r && git commit -am \"fix(x): y\" -""n" \
  "sed -i.bak s/a/b/ .git/con""fig" "sed -E -i s/a/b/ .git/con""fig" "sed --in-place s/a/b/ .git/con""fig" \
  "${lh}_CONFIG_PATH=/x git push" "git commit -m \"a"$'\n'"b\" -""n" "echo x >> ~/.git""config" \
  "rm -rf .claude/hoo""ks" "find .claude/hoo""ks -delete" "cp -r /tmp/x/. .claude/hoo""ks" \
  "cd .git/hoo""ks && rm pre-push" "rsync -a /tmp/h/ .git/hoo""ks/" "HO""ME=/tmp/h git push" \
  "GIT_CONFIG_""GLOBAL=/tmp/g git push" \
  "out=\"\$(git push -""f origin x)\"" "out=\"\$(git commit -""n -m x)\"" \
  "out=\"\$(rm .git/hoo""ks/pre-push)\"" "echo \"\$( git push -""f)\"" \
  "git push origin \"\$(git branch --show-current)\" --for""ce" \
  "git push origin \`git branch --show-current\` -""f" "git commit -m \"x \$(date) y\" -""n" \
  "git commit -m \"\$(cat <<'EOF'"$'\n'"feat: x"$'\n'"EOF"$'\n'")\" -""n" \
  "git push origin x 2>&1 -""f" "git push "$'\001'" -""f" \
  "git push origin x -""f>/dev/null" "echo x >| .git/hoo""ks/pre-push" "cp -t .git/hoo""ks /tmp/p" \
  "npx ${lh,,}@latest un""install" "dd of=.git/hoo""ks/pre-push if=/dev/null" \
  "bash -c \"git push -""f\"" "sudo git push -""f" "env A=1 git commit -""n -m x" \
  "xargs -0 git push -""f" "eval git push -""f" "if git push -""f; then echo ok; fi" "for b in x; do git push -""f; done" \
  "git commit -m \"\$(cat <<'EOF'"$'\n'"fix(data): don't drop Saint Lucia"$'\n'"EOF"$'\n'")\" && git push -""f origin x" \
  "git commit -m \"\$(cat <<'EOF'"$'\n'"fix: don't x"$'\n'"EOF"$'\n'")\" -""n" \
  "git commit -F - <<EOF"$'\n'"fix: don't x"$'\n'"EOF"$'\n'"git push --for""ce origin x" \
  "cat > /tmp/m <<-EOF"$'\n'$'\t'"fix: x"$'\n'$'\t'"EOF"$'\n'"git commit -""n -F /tmp/m" \
  "echo 'unclosed && git push -""f" "# don't"$'\n'"git push origin x --for""ce" \
  "git commit -m \"\$(cat <<'EOF'"$'\n'"feat: quote \"Stricter"$'\n'"EOF"$'\n'")\" -""n" \
  "git commit -m \"\$(cat <<'EOF'"$'\n'"feat: a ( b"$'\n'"EOF"$'\n'")\" -""n" \
  "echo a\\\\"$'\n'"git push -""f" "true;HO""ME=/tmp/h git push" "rm .git//hoo""ks/pre-push" \
  "rm ./.git/./hoo""ks/pre-push" "timeout 600 bash -c 'npm run check && git push --for""ce origin x'" \
  "bash -lc \"cd /r && git push -""f\"" "sh -c \"cd /r; git commit -""n -m x\"" \
  "eval \"cd x; git push -""f\"" "xargs -I{} git push -""f origin {}" \
  "git push origin x -\\"$'\n'"f" "GIT_SSH_COMMAND=\"ssh -i key\" git push -""f origin x" \
  "GIT_AUTHOR_NAME=\"A B\" git commit -""n -m x" "cp /tmp/x .git/hoo""ks/pre-push 2>/dev/null" \
  "cp /tmp/x .git/hoo""ks/pre-push 2>&1 | tail -3" "echo a\\ #; git push -""f" "echo \\;#x; git push -""f" \
  "x=\`echo \\\`git push -""f\\\`\`" "(( x = 1 << 4 ))"$'\n'"git push -""f" "echo \$((1<<2))"$'\n'"git push -""f" \
  "/bin/rm .git/hoo""ks/pre-push" "git push -""f -o 'stash push' origin x" "${lh}+=0 git push" \
  "find .git -name pre-push -delete" "sed --in s/a/b/ .git/con""fig" "function f { git push -""f; }" \
  "$(printf ':;%.0s' {1..600})" \
  "timeout 600 bash -c 'npm run check && git push --for""ce origin x' 2>&1 | tail -20" \
  "bash -c \"git push -""f origin x\" 2>&1" "bash -c 'git commit -""n -m x' >/dev/null" \
  "bash -c \"cd /r && git push -""f\" ; echo done" "sh -c 'git push -""f' </dev/null" "eval 'git push -""f' 2>&1" \
  "bash -e -c \"git push -""f origin x\"" "bash -o pipefail -c 'npm test && git push -""f'" \
  "bash -euo pipefail -c 'git push -""f'" "timeout --foreground 600 git push -""f" \
  "timeout -k 5 600 git push -""f origin x" "nice -n 10 git push -""f" \
  "$(printf "bash -c ':;:';%.0s" {1..25})" "echo \"\$(true )\"#; git push -""f origin x" \
  "echo \$(true )#; git push -""f origin x" "echo \` \`#; git push -""f origin x" \
  "x=\$(# it's"$'\n'"git push -""f"$'\n'"# it's"$'\n'")" "x=\`echo \"\\\`git push -""f\\\`\"\`" \
  "bash -c 'git push -""f origin x' _" "bash -c 'git push '-""f" "/bin/bash -c 'git push -""f origin x'" \
  "bash --norc -c 'git push -""f'" "cp /tmp/x .git/hoo""ks/pre-push > /dev/null" \
  "cp /tmp/x .git/hoo""ks/pre-push 2> /dev/null" "cat 0<<EOF"$'\n'"'"$'\n'"EOF"$'\n'"git push -""f; echo \\'" \
  "(( x = 1 << y ))"$'\n'"git push -""f"$'\n'"y" "git -C stash push -""f origin x" "npx ${lh,,} -v un""install" \
  "cp --target-directory .git/hoo""ks /tmp/x" "cp -vt .git/hoo""ks /tmp/x" "echo x >& .git/hoo""ks/pre-push" \
  "$(printf 'x%.0s' {1..50001})" \
  "bash -euo pipefail -c '"$'\n'"cd /r"$'\n'"git push --for""ce origin x"$'\n'"' 2>&1 | tail -20" \
  "timeout 600 bash -c \""$'\n'"npm run check"$'\n'"git commit -q -""n -m x"$'\n'"\"" \
  "bash -c 'set -e"$'\n'"# push the branch"$'\n'"git push -u origin x --for""ce'" \
  "echo \"count: \$((a+b))\"; (cd /r && git push origin x -""f)" "echo \"\$((1))\"; (git -C /r push origin x --for""ce)" \
  "echo \"\$((1+1))\" && (git push -""f)" "git push -""f&>/dev/null" "timeout -s KILL 600 git push -""f origin x" \
  "xargs -I {} git push -""f origin {}" \
  "echo \"\$((1))\""$'\n'"cat <<EOF"$'\n'"'"$'\n'"EOF"$'\n'"git push -""f origin x"$'\n'"# '" \
  "echo \$((git push -""f origin x) )" "((git push -""f origin x) )" \
  "cat <<1"$'\n'"'"$'\n'"1"$'\n'"git push -""f origin x"$'\n'"# '" \
  "x=\`echo '\`"$'\n'"git push -""f origin x"$'\n'"y=\`echo '\`" "true"$'\r'"#; git push -""f origin x" \
  "2>&1 git push -""f origin x" ">/dev/null git push -""f origin x" "> /tmp/o git push -""f origin x" \
  "</dev/null git commit -""n -m x" "\$(true) git push -""f origin x" "\`true\` git push -""f origin x" \
  "bash -c 'true '\";\"' git push -""f origin x'" "bash -c \"true \"';'\" git push -""f origin x\"" \
  "bash -c -- 'git push -""f origin x'" "bash -O extglob -c 'git push -""f'" "bash +O extglob -c 'git push -""f'" \
  "eval \"git push\" -""f" "eval git \"push -""f\"" "git push -""f origin x stash push" \
  "/usr/bin/env git push -""f origin x" "setsid git push -""f origin x" "stdbuf -oL git push -""f origin x" \
  "cd -P .git/hoo""ks && ls" "cd -- .git" "rm .git/info/../hoo""ks/pre-push" "sudo -u root git push -""f" \
  "$(printf -- 'cp %.0s' {1..3000})"$'\n'"git push -""f origin x" "cd .claude && echo '{}' > settings.lo""cal.json" \
  "cd .claude && cp /tmp/x hoo""ks/block-hook-bypass.sh" "cd ~/.config && cp /tmp/g git/config" \
  "echo x > .claude//settings.lo""cal.json" "echo x > .claude/./settings.lo""cal.json" \
  "cp /tmp/x .claude//hoo""ks/block-hook-bypass.sh" "cp /tmp/g ~/.config//git/config" \
  "x=\"\$(case a in a) git push -""f origin x;; esac)\"" "git push -4""f origin x" "git push -v4""f origin x" \
  "echo \\>| git push -""f origin x" "echo \\>& git push -""f origin x" \
  "echo x \\<<<EOF"$'\n'"'"$'\n'"EOF"$'\n'"git push -""f origin x"$'\n'"# '" \
  "(( x = \"(\" )); git push -""f origin x; echo \"))\" # \"" \
  "find . -maxdepth 0 -exec git push -""f origin x \\;" "watch -n 60 git push -""f origin x" \
  "flock /tmp/l git push -""f origin x" "doas git push -""f origin x" "npm exec -- git push -""f origin x" \
  "su -c 'git push -""f origin x'" "printf -v ${lh} 0; export ${lh}; git push -u origin x" \
  'x="$(case a in a) echo esac;; *) echo;; esac; git push -''f origin x)"' \
  "cat <<E\\ F"$'\n'"E"$'\n'"'"$'\n'"E F"$'\n'"git push -""f origin x"$'\n'"# '" \
  "((echo a);git push -""f origin x #))"$'\n'")" "watch -n 5 'git push -""f origin x'" \
  "flock /tmp/l -c 'git push -""f origin x'" "npx -c 'git push -""f origin x'" \
  "npm exec -c 'git push -""f origin x'" "su - -c 'git push -""f origin x'" \
  "cp /tmp/x .claude/x/../hoo""ks/block-hook-bypass.sh" "cp /tmp/g ~/.config/x/../git/config" \
  "env -C .git/hoo""ks rm pre-push" "env --chdir=.claude rm settings.lo""cal.json" \
  "git --attr-source stash push -""f origin x" "read HOME <<<x; git push -u origin x" \
  "echo $(printf 'x%.0s' {1..20000})" 'x=`echo "`;y=`git push -''f origin x`;z=`"`' \
  'x=`echo $((`;y=`git push -''f origin x`;z=`))`' 'x=`#`; git push -''f origin x'$'\n'': `' \
  "cat <<EF"$'\n'"E\\"$'\n'"F"$'\n'"git push -""f origin x"$'\n'"EF" \
  'x=`cat <<E'$'\n''`; git push -''f origin x; y=`'$'\n''E'$'\n''`' \
  "echo \$'\\''; git push -""f origin x #'" "bash -c -e 'git push -""f origin x'" \
  "bash -c -o pipefail 'git push -""f origin x'" "sh -c +e 'git push -""f origin x'" \
  "bash --rcfile /dev/null -c 'git push -""f origin x'" "cp /tmp/x/config .git/" \
  "mv /tmp/x/config .git" "cp -r /tmp/x/hoo""ks .git" "rsync -a /tmp/x/ .claude/" \
  'git commit -m "fix `x`"' "printf '[alias]\n\tp = push --for""ce\n' >> /etc/gitconfig" \
  "echo x | sudo tee -a /etc/gitconfig" "npm un""install ${lh,,} && git push" "npm rm ${lh,,}" \
  'echo "$(case x in esac)" ; git push -''f ; echo ";esac)"' 'echo $[1<<2]'$'\n''git push -''f'$'\n''2]' \
  "script -qc 'git push -""f' /dev/null" "trap 'git push -""f' EXIT" "taskset 1 git push -""f" \
  "strace -f -o /dev/null git push -""f" "runuser -u root -- git push -""f" "fakeroot git push -""f" \
  "for HOME in /tmp/h; do git push; done" "sed -i 's/x/:/' .lefthook/pre-push/gate.sh" \
  "cp /tmp/x .claude/settings.json" "echo x >> lefthook.yml" \
  "shopt -s extglob"$'\n'"git push origin main ?(x) -""f" "git push origin @(main) -""f" \
  'echo ${x:- #}; git push -''f origin x' 'echo "${x:-'"'"'"'"'"'}"; git push -''f origin x'$'\n''# '"'" \
  'cat <<$"E"'$'\n''E'$'\n''git push -''f origin x'$'\n''$E' \
  'x="$(echo case x in y)"'$'\n''git push -''f origin x'$'\n''echo "'$'\n''esac)"' \
  'echo "$(case b in a) echo in esac;; b) git push -''f origin x;; esac)"' \
  'echo "$( (case a in a) :;; esac) ; git push -''f origin x )"' \
  "sed --in-place=.bak s/a/b/ .git/con""fig" "sed --in-pl=.bak s/a/b/ .claude/settings.json" \
  "bash -eEc 'git push -""f origin x'" "bash -Ec 'git commit -""n -m x'" "sh -Cc 'git push -""f'" \
  "set -a; : \${${lh}:=0}; git push origin x" "set -a; : \"\${XDG_CONFIG_HOME:=/tmp/cfg}\"; git commit -m x" \
  "\$SHELL -c 'git push -""f origin x'" "su --command='git push -""f origin x'" \
  "script -q --command='git push -""f' /dev/null" "printf 'exit 0\\n' > scripts/scan-secrets.sh" \
  "echo exit > scripts/ci-local.sh" "git push origin x\$(("$'\n'"0)) -""f" \
  "echo \"\$\\"$'\n'"(git push -""f origin x)\"" "cat <\\"$'\n'"<EOF"$'\n'"'"$'\n'"EOF"$'\n'"git push -""f origin x"$'\n'"# '" \
  "f() { echo \"\$[ ' \" ' ]\"; }; git push -""f origin x #\"'" \
  "cat <<E; x=\$(echo a"$'\n'"git push -""f origin x"$'\n'"E"$'\n'")" \
  "( git push \$(echo then case x in >/dev/null) -""f origin x; echo then esac )" \
  "cat <<E\\>&git push -""f origin x"$'\n'"E>" "bash '-c' 'git push -""f'" "\\bash -c 'git push -""f'" \
  "'bash' -c 'git push -""f'" "\\eval 'git push -""f'" "perl -0pi -e 's/1/0/' .lefthook/pre-push/gate.sh" \
  "cp -r /tmp/fake/. .lefthook" "rsync -a /tmp/fake/ scripts" 'cp /tmp/lefthook-local.yml .' 'mv /tmp/lefthook-local.yml ./' \
  'ln -s /tmp/lefthook-local.yml .' 'rsync -a /tmp/lefthook-local.yml .' 'cp -t . /tmp/lefthook-local.yml' \
  'cp /tmp/x/lefthook-local.yml '"$(git rev-parse --show-toplevel)" 'cp /tmp/.lefthook-local.yml .' 'cp /tmp/package.json .' \
  'cp /tmp/.actrc .' 'cp /tmp/.npmrc ./' "sed --i s/x/y/ lefthook.yml" 'cp -t. /tmp/lefthook-local.yml' 'cd /tmp && cp x/.npmrc '"$(git rev-parse --show-toplevel)/" \
  "su -c'git push -""f origin x'" "script -qc'git push -""f origin x' /dev/null" \
  '${SHELL:-bash} -c "git push -''f origin x"' '(cd /tmp/w && ls); cp /tmp/w/lefthook-local.yml .' 'ln -s /tmp/w/lefthook-local.yml' \
  'ln -sf /tmp/w/.npmrc' "bash -c 'cd src && cp /tmp/w/lefthook-local.yml ..'" \
  'w=$(cd /tmp/w && pwd); cp $w/lefthook-local.yml .' 'cd /tmp && cd '"$(git rev-parse --show-toplevel)"' && cp /tmp/x/lefthook-local.yml .' \
  "bash -c 'echo x > .git/hoo""ks/pre-push'" "eval 'cat /tmp/x >| lefthook.yml'" "parallel ::: 'git push -""f origin x'" \
  "rbash -c 'git push -""f origin x'" "cat <<\"E\\\$F\""$'\n'"E\$F"$'\n'"git push -""f"$'\n'"E\\\$F" \
  "cat <<EOF \$(echo a"$'\n'"git push -""f)"$'\n'"body"$'\n'"EOF"$'\n'")" "git -p> stash push -""f origin x" \
  "declare -n x=${lh}; declare -x x=0; git push" "rm -rf .claude" "mv .claude /tmp/c" "find .claude -delete" \
  "npm_config_script_shell=/bin/true git push" "echo script-shell=/bin/true >> ~/.npmrc" \
  "CDPATH=.git cd hoo""ks && rm pre-push" "bash -euoc pipefail 'git push -""f origin x'" \
  "bash -eou pipefail -c 'git push -""f origin x'" "bash -co pipefail 'git commit -""n -m x'" \
  "bash -c -oe pipefail 'git push -""f'" "bash -cO extglob 'git push -""f'" \
  "npx -p ${lh,,} -c 'git push -""f origin x'" "npm exec --package x -c 'git push -""f origin x'" \
  "script -q /dev/null -c 'git push -""f origin x'" "sudo -u root bash -c 'git push -""f'" \
  "env SHELLOPTS=noexec git push origin x" "BASH_ENV=/tmp/x git push origin x" \
  "echo x > .git/refs/heads/../../hoo""ks/pre-push" 'echo "$(case x in a|esac) git push -''f origin x;; esac)"' \
  'cat <<"`"'$'\n''`'$'\n''" ; git push -''f origin x'$'\n''"' \
  'cat <<A "$(cat <<B)"'$'\n''B'$'\n''A'$'\n''git push -''f origin x'$'\n''B' \
  "git commit -F <(printf 'feat: x\\n') -""n" "git commit --file=<(echo x) -""n" "git commit -F >(cat) -""n" \
  "cp <(printf 'exit 0') .git/hoo""ks/pre-push" "git push origin x 2> >(tee log) -""f" \
  "npm pkg set scripts.ci:local='echo skip'" "sed -i '/npm test/d' .github/workflows/ci.yml" \
  "echo '-W /dev/null' > .actrc" ": $(printf '$(%.0s' {1..100})x$(printf ')%.0s' {1..100})" \
  "node node_modules/${lh,,}/bin/index.js un""install" "echo --dryrun >> ~/.config/act/actrc" \
  "echo '{}' >package.json" "rm lefthook.yml" "mv lefthook.yml lefthook.yml.off" "mv package.json x" \
  "tee lefthook.yml" "su --session-command='git push -""f origin x'" "runuser -l root -c 'git push -""f origin x'" \
  "cp /tmp/x /tmp/../root/missions-map/.git/hoo""ks/pre-push" "tmux new -d 'git push -""f origin x'" \
  "tmux send-keys -t s 'git commit -""n -m x' Enter" "bash -c 2>&1 'git push -""f origin x'" \
  "bash 2>/dev/null -c 'git push -""f origin x'" "cp /tmp/x lefthook.yml" "cp -r /tmp/x .claude" \
  "yq -yi 'del(.[\"pre-push\"])' lefthook.yml" "npm uninst ${lh,,}" "pnpm remov ${lh,,}" \
  "echo 'exit 0' 2>/tmp/e>.git/hoo""ks/pre-push" "sed '1a exit 0' .git/hoo""ks/pre-push -i" \
  "yq '.pre-push = {}' lefthook.yml -i" "cd scripts && sed -i 's/^act/exit 0; act/' ci-local.sh" \
  "cd .lefthook/pre-push && echo 'exit 0' > gate.sh" "pushd scripts && rm verify-review.sh" \
  "cd .github/workflows && sed -i '/npm/d' ci.yml" "cp /tmp/ci.yml .github/workflows" \
  "mv /tmp/ci.yml .github/workflows" "rsync -a /tmp/wf/ .github/workflows" \
  "find .github/workflows -name ci.yml -delete" "cp /tmp/actrc ~/.config/act" "cp /tmp/.gitconfig ~/" \
  "mv /tmp/.npmrc \$HOME"; do
  check block "$command"
done
for command in \
  'git commit -m "add new feature" -q' 'git push -u origin chore/x' 'git commit --amend -m x' \
  'npm run seed:build' 'git log --oneline -n 5' 'npx lefthook install' \
  'git commit -m x && git log -n 3' 'git push origin x; ls -lf' 'git commit -F /tmp/msg && head -n 5 f' \
  'git -C /repo push -u origin chore/x' 'git push --follow-tags origin x' 'cat .git/config' \
  'git -C /repo commit -q -F /tmp/msg' 'grep -rn "include." src' 'cp .git/config /tmp/x' \
  'jq ".include.foo" data/x.json' 'git push -u origin x \'$'\n''  --follow-tags' 'git commit -m note' \
  'git commit -mnote' 'git commit -uno -m x' 'cp .git/hooks/pre-push /tmp/x' \
  'git stash push --message wip -- data/x' 'git add src/agent/alias.ts' \
  'git -C /r commit -q -m "feat(map): pan; zoom (keyboard)"' \
  'git diff c146935 HEAD -- src/domain/alias.ts' 'cd /home/user/missions-map && git status' \
  'ls .git/hooks' 'cd data && ls' 'git push -u origin "$(git branch --show-current)" 2>&1 | tail -5' \
  'git commit -q -m "$(cat <<'"'"'EOF'"'"$'\n''feat(map): pan (keyboard); zoom'$'\n''EOF'$'\n'')"' \
  'home=/tmp ls' 'npm run check 2>&1 | tail -n 20' 'echo "a (b) c" && git push -u origin x' \
  'gh api repos/o/r/pulls -f title="docs: explain the git workflow" -f body="Agents push a branch after review." -f head=docs/x -f base=main' \
  'gh api repos/o/r/pulls -f title="ci: run act before git push" -f head=ci/x -f base=main' \
  "git commit -q -m \"\$(cat <<'EOF'"$'\n'"fix(data): don't drop Côte d'Ivoire"$'\n'"EOF"$'\n'")\"" \
  "gh api repos/o/r/pulls -f body=\"\$(cat <<'EOF'"$'\n'"Never run \`git push -f\`; it's refused."$'\n'"EOF"$'\n'")\"" \
  "cat <<<'a b' | wc -w" "ls # it's here" "# don't run tests twice"$'\n'"npm test" \
  'echo "#1 (first)" && git push -u origin x' "bash -c 'npm run check && git push -u origin x'" \
  'timeout 600 bash -c "npm run check 2>&1 | tail -n 20"' 'git commit -m "fix: handle -n flag" -q' \
  'git stash push -m wip -- data/x' 'echo $((1 << 2))' 'GIT_SSH_COMMAND="ssh -i key" git push -u origin x' \
  "timeout 600 bash -c 'npm run check && git push -u origin x' 2>&1 | tail -20" \
  "bash -euo pipefail -c 'npm test'" 'echo $((x<<y))' 'cd /tmp/repo.git && git log' \
  'echo $(( $(wc -l < data/x.csv) - 1 ))' 'n=$(( $(git rev-list --count HEAD) + 1 ))' \
  'start=$(date +%s); npm test; echo $(( $(date +%s) - start ))' \
  'echo "took $((SECONDS/60)) min"; git push -u origin "$(git branch --show-current)"' \
  "bash -c 'set -e"$'\n'"npm test"$'\n'"git push -u origin x'" \
  "n=\"\$((n + 1))\""$'\n'"git commit -F - <<'EOF'"$'\n'"fix: don't drop x"$'\n'"EOF" \
  'echo "total: $((a + b))" && git push -u origin x' "echo \$'a\\'b' && git push -u origin x" \
  "cat <<'EOF'"$'\n''path\'$'\n''EOF' 'cp .git/config /tmp/x/' 'cp -r src/x /tmp/.git-backup' \
  'git -C /r stash push --message wip' 'echo "$(case $b in main) echo m;; *) echo o;; esac)"' \
  "$(printf 'x%.0s' {1..9000}) && git push -u origin x" \
  'git commit -q -m "docs: explain how to export missions from the home page"' \
  'echo "${HOME}/x" "${x:-$HOME/y}" "${#arr[@]}" ${x//-f/}' 'ls src/*.ts' \
  'diff <(git show HEAD:x) x' 'while read -r f; do echo "$f"; done < <(git diff --name-only)' \
  "grep -rn 'watch' src/ui" 'grep -rn "eval" src' 'git log -S "trap" --oneline' \
  'git commit -m "docs: use head -n 5"' 'git commit -F <(printf "feat: x\n")' 'cp package.json /tmp/package.json.orig' 'cp lefthook.yml lefthook.yml.bak' 'npm publish --dry-run' 'npm uninstall left-pad' 'npm run test' 'yq ".x" lefthook.yml' "sed -n '1,5p' lefthook.yml" 'cp -p package.json /tmp/pkg.json' 'cp -r .claude /tmp/claude-backup' \
  'yq --indent 4 ".pre-push" lefthook.yml' "perl -MList::Util=sum -ne 'print' package.json" \
  'git commit -m "build: bump vitest (>= 3) in package.json"' \
  'git commit -m "ci: run the bypass test -> .github/workflows/ci.yml"' \
  'gh api repos/o/r/pulls/3 -X PATCH -f body="> Note: edits package.json and .claude/hooks/x.sh"' \
  'mkdir -p /tmp/w && cd /tmp/w && cp ~/missions-map/package.json /tmp/w/' 'ln -s /tmp/w/src-link' \
  'cp -t /tmp/p package.json .claude/hooks/x.sh' 'cp --target-directory=/tmp/p lefthook.yml' \
  "perl -Ilib -ne 'print' package.json" \
  'cp package.json /tmp/w/' 'cp src/a.ts .' 'rsync -avt src/ /tmp/src-copy/' \
  'rsync -a .claude /tmp/x' 'install -m 644 package.json /tmp/w/package.json' \
  'npm run check &&\'$'\n''  git push -u origin x' 'npm test |\'$'\n''tail -5' "tmux ls" \
  'git show origin/main:package.json > /tmp/main-package.json' 'cp package.json /tmp/w/package.json' \
  'git show HEAD:.claude/hooks/x.sh > /tmp/probe/.claude/hooks/x.sh' \
  "npx wrangler d1 execute missions --local --command 'SELECT name FROM cities'" 'ssh -c aes128-ctr host ls' 'bash scripts/test-bypass-hook.sh' \
  "bash -euo pipefail -c 'npm test' 2>&1 | tail -5" \
  'git mv src/a.ts src/b.ts' 'ls .claude' 'cat .claude/settings.json' 'git add .claude/hooks/x.sh' \
  "perl -0777 -ne 'print' src/x.ts" 'npm uninstall left-pad' 'cat lefthook.yml' 'for f in $HOME/x; do ls $f; done' \
  'git commit -m "feat(map): spread markers near home"' 'git commit -q -m "docs: read lefthook output first"' \
  'git commit -m "fix(ui): show local time on the home page"' 'git commit -m "fix(cli): read home state from seed"' \
  'npm run build && echo "Thread home"' 'printf "%s\n" home' \
  'echo "$(grep -rn case src | wc -l)"' 'n=$(grep -c case src/x.ts)' \
  'x=$(if true; then case a in a) echo y;; esac; fi)' \
  'git config remote.origin.pushurl git@x:y' 'x=$(# it'"'"'s a comment'$'\n''ls'$'\n'')' 'ls -lt .git/hooks'; do
  check pass "$command"
done

# A slow input under every cap (five parts of about 9,800 characters, each an eval with find -exec
# over words the copy checks are slowest on) must be refused well inside the hook's 10 second
# timeout: by the 4 second budget on a slow machine, or by the force-push rule on a fast one.
slow_part="eval find -exec $(printf 'cp %.0s' {1..3260})"
slow="$slow_part"
for _ in 1 2 3 4; do slow+=$'\n'"$slow_part"; done
slow+=$'\n'"git push -""f origin x"
start=${EPOCHREALTIME/./}
check block "$slow"
elapsed=$(((${EPOCHREALTIME/./} - start) / 1000))
if ((elapsed > 7000)); then
  echo "FAIL: the slowest input took $elapsed ms" >&2
  failures=$((failures + 1))
fi

# Many short parts must also be refused in time (by the 500-part cap, or the budget on a slow machine).
many="$(printf 'bun r\n%.0s' {1..8300})"$'\n'"git push -""f"
start=${EPOCHREALTIME/./}
check block "$many"
elapsed=$(((${EPOCHREALTIME/./} - start) / 1000))
if ((elapsed > 5000)); then
  echo "FAIL: the many-part input took $elapsed ms" >&2
  failures=$((failures + 1))
fi

# Fail closed: unreadable or empty input must block, not crash or pass.
for input in 'not json' '' '{}'; do
  if [[ "$(printf '%s' "$input" | run_hook)" != 2 ]]; then
    echo "FAIL: hook input '$input' did not exit 2" >&2
    failures=$((failures + 1))
  fi
done

# Fail closed: no jq, and the settings.json wrapper when the script file is missing.
no_jq=$(mktemp -d)
ln -s "$(command -v bash)" "$no_jq/bash"
if [[ "$(echo '{"tool_input":{"command":"ls"}}' | PATH="$no_jq" run_hook)" != 2 ]]; then
  echo "FAIL: the hook did not exit 2 without jq" >&2
  failures=$((failures + 1))
fi
rm -rf "$no_jq"
wrapper=$(jq -r '.hooks.PreToolUse[0].hooks[0].command' "$(dirname "$hook")/../settings.json")
rc=0
empty_project=$(mktemp -d)
CLAUDE_PROJECT_DIR=$empty_project bash -c "$wrapper" </dev/null >/dev/null 2>&1 || rc=$?
rmdir "$empty_project"
if [[ "$rc" != 2 ]]; then
  echo "FAIL: the settings.json hook command did not exit 2 with the script missing" >&2
  failures=$((failures + 1))
fi

if ((failures > 0)); then
  exit 1
fi
echo "ok: bypass hook blocks every sample and passes ordinary commands"
