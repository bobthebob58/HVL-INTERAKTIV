# tools/ticket-check

## Purpose

Checks a problem ticket before the AI that helps maintain HVL Interaktiv reads it (`NFR-010`, D-186,
[docs/ops/software-factory.md](../../docs/ops/software-factory.md) §2). Support turns a problem report from
«Har du problem med HVL Interaktiv?» (D-156) into a ticket in a private place, with the form in this folder. The AI's
ticket run fetches the ticket, GitHub's record of its events and its comments into files, runs this check, and reads
the ticket only after «godteke».

| Refused («avvist») when | Words in the verdict |
|---|---|
| Title, text and comments together are over 20 000 characters, each text counted once by the longest form GitHub gave it in (checked first, nothing longer is read) | for lang (over 20 000 teikn) |
| The ticket is closed | lukka |
| It has the label `tryggleik` or `security`: a security problem goes to the private channel, never to the AI | merkt som tryggleiksproblem (send til den private kanalen) |
| It has no label `klar` | ikkje godteken |
| The latest time `klar` was set, it was set by a login not on the list (an empty list accepts no one) | godteken av ein som ikkje står på lista |
| The ticket changed after it was accepted: its `updated_at` is more than two seconds after `klar` was set (setting a label updates it in the same second), or a comment was written or changed after that | endra etter at ho vart godteken (set «klar» på nytt) |
| GitHub's comment count is more than the comments handed over | ikkje alle kommentarane er med |
| An e-mail address or a Feide ID in the title, the text (`body`, `body_text` or `body_html`) or a comment: an address character before an `@` and a place after it (a name, a dot and a last part of two or more letters, also when the name starts with a digit: `3t.no`); also `(at)`, `[at]`, `{at}`, `(krøllalfa)`, `%40`, `(dot)`, `[.]`, `(punktum)`, the word `dot`, spaces, tabs or line breaks around the `@`, a space around a dot before small letters, look-alike signs (Unicode NFKC) and invisible format characters; the word `at` when the word before holds a dot, an underscore or a digit, or `dot` follows the next word. Not an address: `@ 14.30`, `ltijs@7.0.7` (also before a new sentence in small letters: a dot with a space beside it counts only after a part that holds a letter), `@hvl. Takk`, `veit at bilete.jpg`, and the image naming `bilete@2x.png` or `@1.5x.png` (a scale, `x`, a dot and an image extension) | e-postadresse eller Feide-ID |
| Digits in groups with up to three spaces, dots, slashes, hyphens or dashes between them, in a shape a number is written in (11 together; six as one group or as three of two, then five as one group, three and two, or two and three; four and two, or a date with its year in full, then five as one group), whose first four can be a day and a month of birth (day 01–31 or 41–71, month 01–12, 41–52 or 81–92), whatever the control digits: `010190 12345`, `010190/12345`, `01.01.90 12345`, `010190 123 45`, `0101 90 12345`, `01.01.1990 12345`. A bank account number written `1503.26.12345` has the same shape and is refused too when it starts like a date | noko som kan vere eit fødselsnummer, D-nummer eller H-nummer |

The verdict names only these reasons. It never prints the text it found, and never says who set a label.

What no check can recognise: a name, a course or a description of someone's situation in the free text (DPIA
residual R46). The form asks support to remove them, and support's review is the safeguard. The check also misses
an address written in ways it does not know (`ola(a)hvl.no`, the bare word `krøllalfa` without brackets) and a
number broken by words, a comma or a line break («fødd 010190, personnummer 12345»). It refuses some ordinary text
too: a date followed by five digits (`02.12.26 10432`), and the word `at` after a word with a digit when an address
of a web page follows («Chrome 131 at interaktiv.hvl.no»); such a ticket goes back to support to be reworded.

## How to run

```bash
npm run ticket:check -- --ticket issue.json --events events.json --comments comments.json --accepters logins.txt
npx vitest run --project tools tools/ticket-check     # the tests
```

- `issue.json`: the ticket as GitHub's REST API gives it (`title`, `body`, `state`, `labels`, `comments`, `updated_at`).
- `events.json`: its events (`/issues/<n>/events`, every page), where `labeled` events name who set a label and when.
- `comments.json`: its comments (`/issues/<n>/comments`, every page; `[]` when there are none). Each is checked, and
  the check refuses a ticket whose comment count is more than the comments handed over.
- `logins.txt`: who may accept tickets, one login per line, `#` starts a comment. It is given at run time and never
  kept in this repository.

Fetch every page with `gh api --paginate --slurp …` and pass the pages as one list (`jq 'add // []'`), or fetch with
`per_page=100` when a ticket has fewer.

**After an edit, accept again.** The check compares what was accepted with what the AI would read: a ticket or a
comment changed after `klar` was set is refused until a person on the list removes `klar` and sets it again. The AI
reads only the ticket and comments files the check read, never the events file (GitHub keeps old titles there), and
its own draft reply on the ticket changes the ticket, so it reads the ticket again only after a new acceptance.

Exit code 0 with «godteke»: the AI may read the ticket. Exit code 1 with «avvist: …»: it may not; the run tells
support the reasons. Exit code 2: a file is missing or is not what it should be; the message names only the option.

## The private ticket place

The owner creates it (a private GitHub repository is the simplest), with the labels `sak`, `klar` and `tryggleik`
(`TICKET_LABELS`), and copies [ticket-form.yml](ticket-form.yml) into its `.github/ISSUE_TEMPLATE/`. The form has no
field for a name, an address or an ID, and asks for a tick that personal data is removed. GitHub enforces a form's
required fields in public repositories only, so in the private place the tick is a reminder: copy
[ticket-chooser.yml](ticket-chooser.yml) as `.github/ISSUE_TEMPLATE/config.yml` too, so blank tickets are off and every
ticket starts from the form. Their syntax is checked here
with `tools/issue-forms`' rules. Where the place is and who may accept tickets stay private (software-factory.md §5).

## Module map

| File | What it does |
|---|---|
| `cli.mjs` | `npm run ticket:check`: reads the files, prints one verdict line, sets the exit code |
| `ticketRules.mjs` | The rules above: length, state, labels, who accepted, and personal data; the verdict's words |
| `personalData.mjs` | Finds an address or a possible national identity number, in linear time |
| `ticket-form.yml`, `ticket-chooser.yml` | The ticket form, in Nynorsk, and the chooser that turns blank tickets off |
| `test/` | `personalData.test.mjs`, `ticketRules.test.mjs`, `realReport.test.mjs` (D-156's real report text with the facts the page gathers, from seven browsers, in the portal and Canvas, in three languages), `ticketCli.test.mjs`, `ticketForm.test.mjs`, and `linearPatterns.test.mjs`, which runs the slow-pattern lint rules of D-127 on the check's own files |
