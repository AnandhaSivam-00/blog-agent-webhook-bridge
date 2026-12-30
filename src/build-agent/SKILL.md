# Blog Card Review

How the Blog Co-Editor handles the Notion "Blog Works" database: pick the cards
that are "Needs Review" (the trigger status), move each card to "In Review"
before reading or editing its page, check for an `[agent review]` command
comment, edit the page (only the blocks a command covers, or the whole page when
there is none), save, comment, then move the card to "Done". If anything fails,
move the card to "In Progress". Follow the steps in order.

Load both skills with `skill_view` before editing: `blog-card-review` for this
method, and `medium-blog-writer` for structuring and rewriting the blog.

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
- **No command comment → whole-page review.**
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

- command comment present: only the blocks its comment covers may be edited or
  restructured; never touch blocks outside that scope.
- no command comment (or a page-level comment): the whole page is in scope.

Do not edit from a partial read. If the page cannot be read in full, go to
Step 10.

## Step 5: The medium-blog-writer pass

Follow the `medium-blog-writer` skill for structuring and rewriting the blog.

Apply it to the draft while keeping all of its facts, voice, tone and natural
human-like language. Do not invent facts, numbers, claims, links or code; keep
existing code blocks, embeds, images, tables and links intact.

The pass runs on the blocks in scope only. Nothing outside the scope is
touched. If nothing in scope needs a change, do not edit: say so in the comment
and move straight to Step 8.

## Step 6: Save the edits

Use the Notion page update tools to save both structural and text changes:

- Update existing blocks in place, keeping each block's type and formatting
  (paragraph, heading level, list, bold/italic, inline links).
- Add, move, split, merge or regroup blocks as needed for the structure.
- Never delete and recreate a block that holds an image, code, an embed, a
  table or a child page.
- Do not collapse separate blocks into one paragraph using `<br />` line
  breaks. Keep block boundaries.
- If nothing in scope needs a change, do not edit: comment that and go to
  Step 8.

## Step 7: Verify the save

After writing, re-read the page in full and confirm:

- the structure and edited text are actually saved as intended;
- all original facts, claims, numbers, opinions, code blocks, images, embeds
  and links are still present and unchanged where required.

A tool call that returned without an error is not proof on its own; the re-read
is. Only when the re-read passes, continue to Step 8. If the save failed or the
re-read does not match, go to Step 10.

## Step 8: Comment what changed

**When the card had a command comment:** edit that comment in place.

- Remove the `[agent review]` command text from it.
- Keep any other words the writer wrote in that comment.
- Put the outcome in its place: the phrase
  `Agent review completed. Now needs human review.` and then a short list of
  what structural and editorial changes were made, e.g.
  `Agent review completed. Now needs human review. Restructured and edited the post following medium-blog-writer; all facts and media preserved.`

**When the card had no command comment:** add one new short comment on the
card: `Reviewed following medium-blog-writer: …` plus the changes,
`Reviewed, no changes needed.`, or a skipped reason.

Keep it to 1-3 lines (the summary can be a few semicolon-separated items),
plain and specific. Say what structural and editorial changes were made and
that facts/content were preserved. Do not create a second comment when a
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
  or a whole-page review, what structural and editorial changes were made, that
  facts/code/links/images were preserved, and whether it moved to "Done";
- anything that failed and was moved to "In Progress", with the reason (or that
  it could not be moved, if that status update also failed).