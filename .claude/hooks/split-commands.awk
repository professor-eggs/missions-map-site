# Splits a shell command into its simple commands, one per output line, for block-hook-bypass.sh.
# Breaks at ; & | ( ) and newlines outside quotes. A command substitution $( ... ), quoted or not,
# becomes its own line(s), and the outer command keeps a placeholder word (SUB) in its place so the
# flags after it stay with it: git push origin "$(git branch) " -f stays whole. Backtick
# substitution is refused outright: bash ends it at the next backtick whatever the quoting or
# nesting, and tracking that is not worth the risk when $( ) does the same job.
# Quotes are kept; the hook strips them afterwards. Inside quotes, blanks become \037 and newlines
# \036 (and < > become \034 \035, so quoted text is never read as a redirection), so a quoted value (GIT_SSH_COMMAND="ssh -i key", -m "fix -n bug") stays one word and a
# multi-line bash -c script can be split again by the hook.
# The whole input is one record (the hook replaces control characters before calling this).
#
# A frame stack tracks where we are: top, sub ($( )), dq (inside "...") or arith ($(( )) or
# (( ))). dq and arith frames write into the nearest owning frame's line. parens[] counts
# subshell ( ) inside a frame, so the ) that closes $( is told apart from one that closes a
# subshell.

function out(s) { line[owner[depth]] = line[owner[depth]] s }
function flush(f) {
  if (line[f] ~ /[^[:space:]]/) print line[f]
  line[f] = ""
}
function push(kind) {
  depth++
  # Deeper nesting than any real command; refuse rather than spend time on it.
  if (depth > 64) unbalanced()
  type[depth] = kind
  parens[depth] = 0
  cases[depth] = 0
  owner[depth] = (kind == "dq" || kind == "arith") ? owner[depth - 1] : depth
  if (owner[depth] == depth) line[depth] = ""
}
function pop() {
  if (owner[depth] == depth) flush(depth)
  depth--
}

# Skips the bodies of pending heredocs, starting at the newline at pos. A heredoc body is data,
# not commands, so its quotes and backticks must not be parsed. Returns the position of the
# newline that ends the last delimiter line. In a body with an unquoted delimiter, bash joins a
# line ending in a backslash to the next before comparing it with the delimiter; such a line is
# refused rather than joined.
function skip_bodies(pos,   k, rest, eol, ln, found) {
  for (k = 1; k <= heredocs; k++) {
    found = 0
    while (pos < n) {
      rest = substr($0, pos + 1); eol = index(rest, "\n")
      ln = eol ? substr(rest, 1, eol - 1) : rest
      pos += eol ? eol : length(rest)
      if (strip_tabs[k]) sub(/^\t+/, "", ln)
      if (ln == delimiter[k]) { found = 1; break }
      if (!quoted_delimiter[k] && ln ~ /\\$/) unbalanced()
    }
    # An unterminated heredoc would hide everything after it.
    if (!found) unbalanced()
  }
  heredocs = 0
  return pos
}

# Marks input the shell itself could not parse (an unclosed quote or substitution). The hook
# refuses it, so an unbalanced quote cannot swallow the commands after it. Nothing after it
# matters, so stop there.
function unbalanced() { print "@@unbalanced@@"; exit }
function backtick() { print "@@backtick@@"; exit }

# A new command starts here: case and esac count only in this position.
function command_start() { cmd_start = 1; cur_word = "" }
# word_cmd: the current word began as a command word, so a keyword in it (then, do, ...) starts
# a new command; echo then does not.
function in_word(w) { if (cur_word == "") word_cmd = cmd_start; cmd_start = 0; after_pipe = 0; cur_word = cur_word w }

BEGIN { RS = "\001" }

{
  depth = 0; type[0] = "top"; owner[0] = 0; line[0] = ""; parens[0] = 0; cases[0] = 0; heredocs = 0
  command_start()
  # last_escaped: position of the last character escaped by a backslash, so \> or \< is not
  # read as part of a redirection or heredoc operator.
  last_escaped = 0
  # word_start: the next character starts a word (after an unescaped blank or an operator).
  word_start = 1
  n = length($0)
  for (i = 1; i <= n; i++) {
    c = substr($0, i, 1); next_c = substr($0, i + 1, 1); prev_c = substr($0, i - 1, 1)
    prev_op = (last_escaped == i - 1) ? "" : prev_c
    # A backslash-newline joins lines; any other backslash escapes the next character.
    # A backslash-newline inside a word would join operators the lookaheads below cannot see
    # ($\<newline>(, <\<newline><); only one after a blank or an operator (&&\) is accepted.
    if (c == "\\" && next_c == "\n") { if (prev_c !~ /[ \t;&|(]/) unbalanced(); i++; continue }
    # An escaped blank stays inside the word, as a quoted one does (\037).
    if (c == "\\") { out(c (next_c ~ /[ \t]/ ? "\037" : next_c)); i++; last_escaped = i; word_start = 0; in_word(c); continue }
    if (c == "$" && next_c == "(" && substr($0, i + 2, 1) == "(") { out("SUB"); in_word("SUB"); push("arith"); i += 2; continue }
    if (c == "$" && next_c == "(") { out("SUB"); push("sub"); i++; word_start = 1; command_start(); continue }
    if (c == "`") backtick()
    # ${...}: bash nests quotes and substitutions inside it and never reads # there as a comment.
    # Only a plain body is accepted (${x}, ${x:-default}, ${x//-f/}, ${arr[@]}, ${x:-$HOME/y});
    # anything with blanks, quotes, backslashes, braces, ( or a nested substitution is refused.
    if (c == "$" && next_c == "{") {
      close_at = index(substr($0, i + 2), "}")
      if (close_at == 0) unbalanced()
      body = substr($0, i + 2, close_at - 1)
      if (body ~ /[ \t\n'"`\\{(]/ || body ~ /\$[('"{]/) unbalanced()
      out(substr($0, i, close_at + 2)); i += close_at + 1; word_start = 0; in_word("${")
      continue
    }
    # The old arithmetic form $[ ... ] is not tracked, quoted or not; refuse it (use $(( ))).
    if (c == "$" && next_c == "[") unbalanced()
    if (type[depth] == "dq") {
      if (c == "\"") { depth--; out(c); word_start = 0; continue }
      out(c == "\n" ? "\036" : c ~ /[ \t]/ ? "\037" : c == ">" ? "\035" : c == "<" ? "\034" : c)
      continue
    }
    # Arithmetic: ( ) nest, )) at nesting zero closes it, << is a shift. $( ) inside is handled above.
    if (type[depth] == "arith") {
      if (c == ")" && next_c == ")" && parens[depth] == 0) { pop(); out("))"); i++; word_start = 0; continue }
      # A lone ) at nesting zero: this was $( or ( holding a subshell, not arithmetic. Refuse it
      # rather than guess where the subshell ends.
      if (c == ")" && parens[depth] == 0) unbalanced()
      # The shell honours quotes when matching the parentheses; refuse rather than track them.
      if (c == "'" || c == "\"") unbalanced()
      if (c == "(") parens[depth]++
      if (c == ")" && parens[depth] > 0) parens[depth]--
      out(c == "\n" ? "\036" : c)
      continue
    }
    # Unquoted: top or sub. ANSI-C quoting $'...' ends at a ' that no backslash escapes.
    if (c == "$" && next_c == "'") {
      j = i + 2
      while (j <= n && substr($0, j, 1) != "'") j += (substr($0, j, 1) == "\\") ? 2 : 1
      if (j > n) unbalanced()
      quoted = substr($0, i, j - i + 1)
      gsub(/\n/, "\036", quoted)
      gsub(/[ \t]/, "\037", quoted)
      gsub(/>/, "\035", quoted)
      gsub(/</, "\034", quoted)
      out(quoted)
      i = j; word_start = 0; in_word(c)
      continue
    }
    if (c == "'") {
      close_at = index(substr($0, i + 1), "'")
      if (close_at == 0) { unbalanced(); close_at = n - i + 1 }
      quoted = substr($0, i, close_at + 1)
      gsub(/\n/, "\036", quoted)
      gsub(/[ \t]/, "\037", quoted)
      gsub(/>/, "\035", quoted)
      gsub(/</, "\034", quoted)
      out(quoted)
      i += close_at; word_start = 0; in_word(c)
      continue
    }
    if (c == "\"") { out(c); push("dq"); word_start = 0; in_word(c); continue }
    # A comment runs from a # that starts a word to the end of the line.
    if (c == "#" && word_start) {
      eol = index(substr($0, i), "\n")
      i = eol ? i + eol - 2 : n
      continue
    }
    if (c == "(" && next_c == "(" && word_start) { out("(("); in_word("(("); push("arith"); i++; continue }
    # Extended glob groups (@(x), ?(x), !(x), +(x), *(x)) are part of one word in bash; refuse them
    # rather than split them as subshells.
    if (c == "(" && !word_start && prev_op ~ /^[@?!+*]$/) unbalanced()
    # case ... esac inside $( ): the ) after each pattern does not close the substitution. case and
    # esac count only as command words (after ; && || | ( newline $( or then/do/else/{/!).
    # Counting is only safe at the top of the $( ): a case inside a subshell there is refused, and
    # so is a word "case" that is not a command word but reads like one (echo case x in y).
    # After | (a pattern list a|esac, or a pipe) case and esac are never command words.
    if (word_start && type[depth] == "sub" && after_pipe && substr($0, i, 5) ~ /^(case|esac)([ \t\n;&|)]|$)/) unbalanced()
    if (word_start && type[depth] == "sub" && substr($0, i, 5) ~ /^case[ \t\n]/) {
      if (cmd_start && parens[depth] == 0) cases[depth]++
      else if (cmd_start || substr($0, i, 300) ~ /^case[ \t\n]+[^ \t\n;&|()]+[ \t\n]+in([ \t\n;]|$)/) unbalanced()
    }
    # esac as a command word closes the case; the word esac anywhere else inside one (case x in
    # esac, echo esac) is refused.
    if (word_start && type[depth] == "sub" && cases[depth] > 0 && substr($0, i, 4) == "esac" && substr($0, i + 4, 1) ~ /^([ \t\n;&|)]|)$/) {
      if (cmd_start) cases[depth]--
      else unbalanced()
    }
    # A heredoc (<<WORD, <<-WORD, <<'WORD', not <<<): remember the delimiter; its body follows the
    # next unquoted newline.
    if (c == "<" && next_c == "<" && prev_op != "<" && substr($0, i + 2, 1) != "<") {
      j = i + 2; tabs = 0
      if (substr($0, j, 1) == "-") { tabs = 1; j++ }
      while (substr($0, j, 1) ~ /[ \t]/) j++
      # The delimiter word with its quoting removed: a backslash keeps the next character and a
      # quoted span is copied whole, blanks included (<<E\ F and <<'E F' both end at "E F").
      word = ""; seen = 0; quoted_word = 0
      while (j <= n) {
        d = substr($0, j, 1)
        if (d == "\\") { word = word substr($0, j + 1, 1); j += 2; seen = 1; quoted_word = 1; continue }
        if (d == "'" || d == "\"") {
          q = index(substr($0, j + 1), d)
          if (q == 0) unbalanced()
          # Inside "..." bash removes some backslashes; refuse any rather than model which.
          # A backtick or $ there is a substitution in bash; refuse those too.
          if (substr($0, j + 1, q - 1) ~ /[\\`$]/) unbalanced()
          word = word substr($0, j + 1, q - 1); j += q + 1; seen = 1; quoted_word = 1
          continue
        }
        if (d ~ /[ \t\n;&|()<>]/) break
        # $"E", $'E' and $(...) delimiters are quoted differently by bash; refuse them.
        if (d == "$") unbalanced()
        if (d == "`") backtick()
        word = word d; j++; seen = 1
      }
      if (seen) {
        heredocs++; delimiter[heredocs] = word; strip_tabs[heredocs] = tabs
        quoted_delimiter[heredocs] = quoted_word; heredoc_depth[heredocs] = depth
      }
      # The delimiter's last character never joins an operator after it (<<E\>&cmd).
      out(substr($0, i, j - i)); i = j - 1; last_escaped = i; in_word("<<")
      continue
    }
    if (c == ")" && type[depth] == "sub" && parens[depth] == 0 && cases[depth] > 0) { flush(owner[depth]); word_start = 1; command_start(); continue }
    if (c == ")" && type[depth] == "sub" && parens[depth] == 0) {
      # bash drops a heredoc still waiting for its body when the $( ) closes; refuse that.
      for (k = 1; k <= heredocs; k++) if (heredoc_depth[k] >= depth) unbalanced()
      pop(); word_start = 0; in_word("SUB"); continue
    }
    # Process substitution <( ) or >( ) is a substitution inside the command's word, like $( ).
    if (c == "(" && (prev_op == "<" || prev_op == ">")) { out("SUB"); push("sub"); word_start = 1; command_start(); continue }
    if (c == "(") { parens[depth]++; flush(owner[depth]); word_start = 1; command_start(); continue }
    if (c == ")") { if (parens[depth] > 0) parens[depth]--; flush(owner[depth]); word_start = 1; command_start(); continue }
    # & inside a redirection (2>&1, >&2, &>) is not a separator.
    if (c == "&" && (prev_op == ">" || prev_op == "<" || next_c == ">")) { out(c); continue }
    # >| is a redirect (noclobber override), not a pipe.
    if (c == "|" && prev_op == ">") { out(c); continue }
    # bash reads a heredoc body only at a newline in the frame that opened it; refuse the rest.
    if (c == "\n") for (k = 1; k <= heredocs; k++) if (heredoc_depth[k] != depth) unbalanced()
    if (c == "\n") { flush(owner[depth]); if (heredocs > 0) i = skip_bodies(i); word_start = 1; command_start(); continue }
    if (c == ";" || c == "&" || c == "|") { flush(owner[depth]); word_start = 1; command_start(); after_pipe = (c == "|"); continue }
    out(c)
    word_start = (c == " " || c == "\t")
    # After a keyword that comes before a command (then case ..., { case ...), a command starts.
    if (word_start) {
      if (word_cmd && cur_word ~ /^(then|do|else|elif|if|while|until|[{!]|time)$/) command_start()
      cur_word = ""
    } else in_word(c)
  }
  if (depth > 0) unbalanced()
  while (depth > 0) pop()
  flush(0)
}
