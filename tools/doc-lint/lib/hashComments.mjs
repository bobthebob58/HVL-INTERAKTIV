/**
 * hashComments — reads the comments and the code words of shell scripts, YAML files and Dockerfiles, whose comments
 * start with `#`, line by line and without a parser.
 *
 * Why: these kinds have simple comment rules, so a careful scan finds the comments; the code is then the words that
 *      are left. The proof that a change touched comments only compares those words before and after (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Shell: a `#` that opens a line or follows a space or tab, outside single or double quotes on that line and
 *     outside a `${…}` expansion, starts a comment to the end of the line. Inside `${…}` bash reads `#` as part of
 *     the expansion, even after a space.
 *   - YAML: a `#` that opens a line or follows a space or tab, outside quotes, starts a comment. YAML opens a quote
 *     only where a value can start, so the apostrophe in «it's» opens none, and two apostrophes inside a
 *     single-quoted string stand for one and do not end it.
 *   - Dockerfile: only a `#` that opens a line, since Docker passes a later `#` on as an argument.
 *   - Not comments, but code: a first line that starts with `#!`, the lines of a shell or Dockerfile
 *     here-document, and the lines of a YAML block scalar (`|` or `>`), whose text is a value. A block scalar ends
 *     at the first line that is not indented past the key that holds it (or past the list dash, for `- |`), so the
 *     keys beside `- run: |` in the same list item are read as keys.
 *   - Code words are split on whitespace, but a quoted string stays one word with its spaces. Each YAML line with
 *     code adds a word for its indentation, which gives YAML its structure.
 *   - Shell and Dockerfile: a line break ends a command, so the first word after one starts with `\n`. A line
 *     that ends in `\` continues onto the next, and the next line's first word has no mark. In a shell script a
 *     comment line inside such a continued command ends the command, so removing it changes the code; Docker
 *     drops comment lines before it joins the lines, so there it does not.
 *   - Known limits, both on the strict side (a comment read as code, so changing it fails the proof): a `#`
 *     right after `;`, `&`, `|`, `(`, `)`, `<` or `>` is read as code, though bash often reads a comment there
 *     (not after the `)` of `$(…)`, nor inside `[[ … ]]`, which a line scan cannot tell apart); and a quoted string
 *     that runs over several lines is read line by line, as if it ended at each line.
 * Collaborators: ./sourceComments.mjs (the only caller).
 * Tests: tools/doc-lint/test/sourceCommentKinds.test.mjs, tools/doc-lint/test/hashCommentEdges.test.mjs
 */

/** A YAML block scalar's indicator, such as `|`, `>-` or `|2+`. */
const BLOCK_SCALAR = /^[|>][0-9+-]*$/;
/** A here-document operator outside quotes (not the `<<<` here-string), with what follows it in the same word. */
const HEREDOC = /^[^'"]*?(?<!<)<<(?!<)-?(.*)$/;

/** Whether a `#` at `index` starts a comment in a line of this kind. */
function startsComment(kind, line, index) {
  if (kind === 'text') return false;
  if (kind === 'docker') return line.slice(0, index).trim() === '';
  return index === 0 || line[index - 1] === ' ' || line[index - 1] === '\t';
}

/** Whether a quotation mark at `index` opens a quoted string in a line of this kind. */
function opensQuote(kind, line, index) {
  if (kind === 'shell' || kind === 'docker') return true;
  return kind === 'yaml' && (index === 0 || /[\s[{,:]/.test(line[index - 1]));
}

/**
 * One line's code words (with their columns), the column where its comment starts (or -1), and whether a shell
 * line ends in a `\` that continues it onto the next line.
 */
function scanLine(line, kind) {
  const words = [];
  let word = null;
  let quote = null;
  let expansions = 0;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quote !== null) {
      word.text += char;
      if (char === '\\' && quote === '"' && index + 1 < line.length) word.text += line[++index];
      else if (char === "'" && quote === "'" && kind === 'yaml' && line[index + 1] === "'")
        word.text += line[++index];
      else if (char === quote) quote = null;
      continue;
    }
    if (char === ' ' || char === '\t') {
      word = null;
      continue;
    }
    if (char === '#' && expansions === 0 && startsComment(kind, line, index)) {
      return { words, comment: index, continues: false };
    }
    if (word === null) words.push((word = { col: index, text: '' }));
    word.text += char;
    if (kind === 'shell' && char === '$' && line[index + 1] === '{') expansions += 1;
    else if (kind === 'shell' && char === '}' && expansions > 0) expansions -= 1;
    if (char === '\\' && kind === 'shell') {
      if (index + 1 === line.length) return { words, comment: -1, continues: true };
      word.text += line[++index];
    } else if ((char === '"' || char === "'") && opensQuote(kind, line, index)) quote = char;
  }
  const continues = kind === 'docker' && /\\[ \t]*$/.test(line);
  return { words, comment: -1, continues };
}

/** The delimiter of a here-document that a line's words open, or null. */
function heredocDelimiter(words) {
  for (let index = 0; index < words.length; index += 1) {
    const match = HEREDOC.exec(words[index].text);
    if (match === null) continue;
    const name = (match[1] || words[index + 1]?.text || '').replace(/^(['"])(.*)\1$/, '$2');
    if (/^[A-Za-z_][\w-]*$/.test(name)) return name;
  }
  return null;
}

/**
 * The column that the lines of a YAML block scalar opened on this line must be indented past, or null when the
 * line opens none: the key that holds the indicator, the list dash for `- |`, or one column before a lone `|`.
 */
function blockColumn(words) {
  if (words.length === 0 || !BLOCK_SCALAR.test(words.at(-1).text)) return null;
  let index = words.length - 2;
  while (index >= 0 && /^[&!]/.test(words[index].text)) index -= 1;
  if (index < 0) return words[0].col - 1;
  if (words[index].text === '-') return words[index].col;
  if (!words[index].text.endsWith(':')) return null;
  return words.find((word) => word.text !== '-').col;
}

/**
 * Reads a shell script, a YAML file or a Dockerfile, line by line.
 * @param {string} text - The file's text.
 * @param {'shell' | 'yaml' | 'docker'} mode - The file's kind.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], tokens: {pos: number, text: string}[]}}
 *   The comments (each a line comment) and the code words, each with its offset, in file order; in a shell script
 *   or Dockerfile, the first word after a line break that ends a command starts with `\n`.
 */
export function readHashComments(text, mode) {
  const comments = [];
  const tokens = [];
  let heredoc = null;
  let block = null;
  let joined = false;
  let lineStart = 0;
  for (const raw of text.split('\n')) {
    const start = lineStart;
    lineStart += raw.length + 1;
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    const indent = line.length - line.trimStart().length;
    let kind = mode;
    if (heredoc !== null) {
      kind = 'text';
      if (line.replace(/^\t+/, '') === heredoc) heredoc = null;
    } else if (block !== null && (line.trim() === '' || indent > block)) kind = 'text';
    else {
      block = null;
      if (start === 0 && line.startsWith('#!')) kind = 'text';
    }
    const { words, comment, continues } = scanLine(line, kind);
    const marked = mode !== 'yaml' && !joined && tokens.length > 0;
    if (mode === 'yaml' && words.length > 0) tokens.push({ pos: start + indent, text: `(indent ${indent})` });
    words.forEach((word, index) => {
      tokens.push({ pos: start + word.col, text: index === 0 && marked ? `\n${word.text}` : word.text });
    });
    if (comment >= 0) comments.push({ pos: start + comment, end: start + line.length, single: true });
    // WHY: Docker drops comment and empty lines inside a continued instruction; bash ends the command at them.
    if (mode !== 'docker' || words.length > 0 || kind === 'text') joined = continues;
    if (kind === 'text') continue;
    if (mode === 'yaml') block = blockColumn(words);
    if (mode !== 'yaml') heredoc = heredocDelimiter(words);
  }
  return { comments, tokens };
}
