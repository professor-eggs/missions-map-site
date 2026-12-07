# Extracts the script of bash -c or eval for block-hook-bypass.sh, removing shell quoting as the
# shell would: '...' literally, "..." keeping the backslash escapes of " \ $ and `, and \x outside
# quotes as x. Input: the words after "bash -c" or "eval" (blanks inside quotes are \037).
# mode=eval: every word, joined with spaces. mode=npx (npx, npm exec): -p/--package take a value,
# and -c must come before the package name; a -c after it belongs to the package
# (npx wrangler d1 execute db --command 'SQL'). mode=shell (bash, sh, ...) and mode=other (su, flock,
# script, npx, npm exec): the script given with -c, reading options as bash does: options may come
# before or after -c, every o or O in a bundle takes the next word (-euoc pipefail 'script'), and
# -- ends the options. For a shell, a plain word before -c is a script file, so there is no -c
# script; the other commands take plain words (a user, a lock file, a package) before -c.

BEGIN { RS = "\001" }

{
  n = length($0); state = ""; words = 0; current = ""; in_word = 0
  for (i = 1; i <= n; i++) {
    c = substr($0, i, 1); next_c = substr($0, i + 1, 1)
    if (state == "'") {
      if (c == "'") state = ""; else current = current c
      continue
    }
    if (state == "\"") {
      if (c == "\"") state = ""
      else if (c == "\\" && index("\"\\$`", next_c) && next_c != "") { current = current next_c; i++ }
      else current = current c
      continue
    }
    if (c == " " || c == "\t" || c == "\n") {
      if (in_word) { word[++words] = current; current = ""; in_word = 0 }
      continue
    }
    in_word = 1
    if (c == "'" || c == "\"") state = c
    else if (c == "\\") { current = current next_c; i++ }
    else current = current c
  }
  if (in_word) word[++words] = current
  if (mode == "eval") {
    for (k = 1; k <= words; k++) printf "%s%s", (k > 1 ? " " : ""), word[k]
  } else if (mode == "npx") {
    for (k = 1; k <= words; k++) {
      w = word[k]
      if (w == "-p" || w == "--package") { k++; continue }
      if (w == "-c" || w == "--call") { if (k < words) printf "%s", word[k + 1]; break }
      if (w ~ /^--call=/) { printf "%s", substr(w, index(w, "=") + 1); break }
      if (w !~ /^-/) break
    }
  } else {
    k = 1; seen_c = 0
    while (k <= words) {
      w = word[k]
      if (w == "--") { if (seen_c && k < words) printf "%s", word[k + 1]; break }
      if (w ~ /^--/) {
        if (w ~ /^--(command|call|session-command)=/) { printf "%s", substr(w, index(w, "=") + 1); break }
        if (w == "--command" || w == "--call" || w == "--session-command") seen_c = 1
        if (w == "--rcfile" || w == "--init-file") k++
        k++
        continue
      }
      if (w ~ /^[-+]./) {
        for (m = 2; m <= length(w); m++) {
          letter = substr(w, m, 1)
          if (letter == "c") seen_c = 1
          # su, runuser and script also take the script joined to -c (su -c'cmd').
          if (letter == "c" && mode == "other" && m < length(w)) { printf "%s", substr(w, m + 1); joined = 1; break }
          if (letter == "o" || letter == "O") k++
        }
        if (joined) break
        k++
        continue
      }
      if (w == "-" || w == "+") { k++; continue }
      # A redirection between the shell and its script (bash -c 2>&1 'script'); a bare operator
      # takes the next word as its target.
      if (w ~ /^[0-9]*[<>&]/) { if (w ~ /^[0-9]*(<|>|>>|>&|<&|&>|>\|)$/) k++; k++; continue }
      if (seen_c) { printf "%s", w; break }
      if (mode == "shell") break
      k++
    }
  }
}
