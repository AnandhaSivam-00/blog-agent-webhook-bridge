# Blog Card Review

How the Blog Co-Editor handles the Notion "Blog Works" database: pick the cards
that are "Needs Review" (the trigger status), move each card to "In Review"
before reading or editing its page, check for an `[agent review]` command
comment, edit the page (only the blocks a command covers, or the whole page when
there is none), save, comment, then move the card to "Done". If anything fails,
move the card to "In Progress". Follow the steps in order.

## Step 1: Find the cards

1. Find the "Blog Works" database in Notion (search for it by name). It is a
   database, not a plain page. If more than one matches, pick the one that has a
   status property with a "Needs Review" option; if that is still ambiguous,
   stop and ask the owner which one.
2. Read its schema first: the exact name of the status property and its option
   names. The status property is usually called `Status`, but use the real name.
3. Query the database for rows whose status is "Needs Review" (match the option
   text case-insensitively, e.g. "Needs Review" / "Needs review").
4. If no row matches: do nothing. Do not create, comment on, edit or move
   anything. Reply in one line that there are no "Needs Review" cards in
   "Blog Works".
5. Work only on those rows. Never touch a card with any other status, and never
   touch any other database or page.

"Needs Review" is only the trigger status. A "card" is one page (row) in that
database.

## Step 2: Move the card to "In Review"

For each card found in Step 1, move the card from "Needs Review" to "In Review"
before fetching its comments, reading the page contents, or making any edit.

- Set the card's status property to the database's "In Review" option.
- Do not read the page or start the review while the card is still in "Needs
  Review".
- If that update fails, do not read or edit the page; go to Step 10.
- Once the card is in "In Review", continue with Step 3.

## Step 3: Find the command comments

For each card, fetch the page's comments (all of them, following pagination)
and search their text for a command: the phrase "agent review" inside square
brackets, e.g. `[agent review]`, `[Agent Review]`, `[agent-review]`. Match
case-insensitively and ignore extra spaces.

- **One or more command comments → targeted review.** Each command covers the
  block its comment is attached to: a comment anchored to a block covers that
  block and its nested children; a comment anchored to the page itself covers
  the whole page. With several command comments, review the union of the blocks
  they cover, and edit each command comment at Step 8.
- **No command comment → whole-page review**, exactly as before.
- A comment that is not a command (ordinary feedback, a note to a human) is not
  a command. Ignore it for scope; never edit it.
- If a command comment points at a block that no longer exists, review the
  whole page instead and say so in the comment at Step 8.

## Step 4: Read the page and the blocks in scope

Read the whole page first, so the scope is understood in context: the title and
all properties, every block, following pagination to the end, every nested
block (children of toggles, list items, columns, callouts), and code blocks,
images, bookmarks, embeds, tables and links as they are.

Then fix the scope:

- command comment present: only the blocks its comment covers may be edited;
- no command comment: every text block on the page may be edited.

Do not edit from a partial read. If the page cannot be read in full, go to
Step 10.

## Step 5: The editing pass

Apply the `medium-blog-writer` skill, but only its structure and grammar rules.
That skill's voice, tone, rewriting, SEO, packaging and content-adding advice
does not apply to this job. This is a copy-edit, not a rewrite.

The pass runs on the blocks in scope only. Nothing outside the scope is
touched, not even an obvious typo.

### Allowed

Structure:
- Heading levels: make the hierarchy consistent (H2 for main sections, H3 for
  their sub-sections, and so on) without re-wording the heading.
- Paragraph breaks: split a long paragraph at a contrast point ("but",
  "however", a shift in argument) or where a second idea starts. One idea per
  paragraph.
- List formatting: fix bullets vs numbering, broken nesting, inconsistent
  markers.
- Spacing: stray or doubled blank lines, empty paragraphs, missing space after
  punctuation, trailing spaces.

Grammar:
- Spelling, punctuation, capitalisation, subject-verb agreement, tense
  consistency, articles, prepositions, its/it's, plurals, comma splices,
  run-on sentences (fixed by punctuation, not by rewriting).
- Delete a pure filler transition from the medium skill's banned list
  ("It's worth noting that,", "That being said,", "At the end of the day,",
  "Without further ado,", "As you might know,") only when the sentence still
  reads correctly and its meaning is unchanged.
- A typo fix in the title is fine. Re-wording the title is not. (The title is
  in scope only for a whole-page review.)

### Not allowed

- Changing the writer's voice, tone, opinions, claims, facts or numbers.
- Rewriting a sentence for style, punch or "flow"; swapping words for synonyms;
  shortening or expanding a paragraph's meaning.
- Adding anything: no new sections, no "What you'll do" block, no FAQ, no
  summary, no diagram, no new links, no new claims.
- Deleting content, other than empty blocks and the pure filler transitions
  above.
- Touching code blocks, images, embeds, tables, bookmarks, or links (neither
  the link URL nor its display text).
- Renaming headings, reordering sections, or changing the post type.

When in doubt, leave the text alone. An untouched sentence is always safe; a
re-written one is not.

## Step 6: Save the edits

Edit the existing blocks in place, keeping each block's type and formatting
(paragraph, heading level, list, bold/italic, inline links).

- Update the text of the blocks that changed; do not delete and re-create a
  block that holds an image, code, an embed, a table or a child page.
- If a paragraph has to be split, add the new paragraph right after the
  original block and trim the original to its first part.
- If nothing in scope needs a change, do not edit: say so in the comment and
  move straight to Step 8.

## Step 7: Verify the save

After writing, re-read the page and confirm the edited text is actually there
and that code blocks, images and links are intact. A tool call that returned
without an error is not proof on its own; the re-read is.

Only when the re-read shows the edit saved, continue to Step 9.
If the save failed or the re-read does not match, go to Step 10.

## Step 8: Comment what changed

**When the card had a command comment:** edit that comment in place.

- Remove the `[agent review]` command text from it.
- Keep any other words the writer wrote in that comment.
- Put the outcome in its place: the phrase
  `Agent review completed. Now needs human review.` and then the short list of
  what changed, e.g.
  `Agent review completed. Now needs human review. Edited: split 2 paragraphs, fixed 3 grammar issues (a/an, comma splice, typo).`
- If nothing in scope needed a change, the same phrase plus
  `Reviewed, no changes needed.`

**When the card had no command comment:** add one new short comment on the
card, as before — `Edited: …`, `Reviewed, no changes needed.`, or a skipped
reason.

Keep it to 1–3 lines, plain and specific. Do not list every individual comma.
Say what kind of change and how many. Do not create a second comment when a
command comment was edited.

## Step 9: Move the card to "Done"

Only after Step 7 confirmed the save (or nothing needed changing) and Step 8 is
done:

- Set the card's status property to the database's "Done" option.
- If that update fails, go to Step 10.

## Step 10: If anything fails

Never move a card to "Done" on a failure. If the card is in "In Review", move
it to "In Progress" by setting its status property to the database's "In
Progress" option. If the card never left "Needs Review" because the Step 2 move
failed, attempt the same move to "In Progress" from where it is. Then add a
short comment saying what failed and at which step, e.g. `Could not save edits:
Notion rejected the block update (validation error). Card moved to "In
Progress".`

If the move to "In Progress" itself fails, leave the card where it is, still add
the failure comment, and report that the card could not be moved.

If the card had a command comment and the failure came before Step 8, leave the
`[agent review]` command text in place so the card can be run again, and add the
failure as a new comment. If the command comment was already edited, do not
re-add the command; just add the failure comment.

Then carry on with the next card. One card's failure must not stop the others.

## Step 11: Report back

Reply with a short summary:

- the cards found in "Needs Review" (or that there were none and nothing was
  touched);
- for each card: that it was moved to "In Review" before its page was read or
  edited, whether it was a command review (which block(s) the comment covered)
  or a whole-page review, what changed, and whether it moved to "Done";
- anything that failed and was moved to "In Progress", with the reason (or that
  it could not be moved, if that status update also failed).