# Adding an agent the script doesn't know

Use this when someone's agent isn't in the `--look` table. Write a small converter that turns its history into the format below, run it on their computer, and pass the result with `--import`.

## The format

One JSON object per line, in a `.jsonl` file.

| Field | Needed | What it is |
|---|---|---|
| `time` | yes | ISO date and time, or a Unix time in seconds or milliseconds |
| `role` | yes | `user` for what the person typed, `assistant` for everything the agent did |
| `agent` | yes | The name to show, up to 24 letters |
| `text` | no | The message. It is counted and thrown away, and never reaches the page |
| `session` | no | Any id that groups messages |
| `model` | no | The model id, such as `gpt-5.3-codex` |
| `tools` | no | A list of tool names the agent used, such as `["read_file", "bash"]` |
| `images` | no | How many pictures came with the message |
| `input_tokens`, `output_tokens` | no | Numbers |
| `id` | no | Unique per reply, so nothing is counted twice |

```json
{"time":"2026-03-02T19:20:00Z","role":"user","agent":"Amp","session":"a1","text":"please fix the login page"}
{"time":"2026-03-02T19:20:40Z","role":"assistant","agent":"Amp","session":"a1","id":"r1","model":"gpt-5.3-codex","tools":["read_file","edit_file"],"text":"Done."}
```

## Writing the converter

1. Find where the agent keeps its history. Look at its documentation first, then in `~/.<name>`, `~/.config/<name>`, `~/.local/share/<name>`, or on a Mac `~/Library/Application Support/<Name>`.
2. Learn the shape without reading the content. Print the keys and types of one record, not the values. It is someone's private history, and you don't need the words to convert them.
3. Open files for reading only. For SQLite use `file:<path>?immutable=1`, which never creates extra files next to the database.
4. Leave out messages the person didn't type: tool results, system text, and summaries the agent wrote for itself.
5. Write the output to a temporary folder, run `--look --import <file>`, and check that the prompts and dates look right to the person.
6. Delete the temporary file afterwards. It contains their messages. The diary keeps the numbers, so `--again` still works.

If the agent is a popular one, a reader in `scripts/agents.mjs` would help everyone. They are 10 to 30 lines each.
