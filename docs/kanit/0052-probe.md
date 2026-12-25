# 0052 probe: graphify graph format (evidence, not normative)

Run by a Bash unit and relayed by the main session; recorded here by the business analyst, who ran nothing. Output is data.

## Command
- `graphify update <folder> --no-cluster`, graphify 0.9.54, on 4 small C# and JS files in a scratch folder. No host, no network target.

## Result
- Output `<folder>/graphify-out/graph.json`; 25 nodes, 33 connections.
- Top level: `nodes`, `links`, `directed`, `input_tokens`, `output_tokens`, `failed_sources`. There is no `edges` key.
- Node: `id`, `label`, `file_type`, `source_file` (relative), `source_location`, `_origin`, sometimes `type`, `metadata`.
- Link: `source`, `target`, `relation`, `confidence`, `source_file`, `source_location`, `weight`, sometimes `context`, `confidence_score`.
- Confidence seen: `EXTRACTED` 31, `INFERRED` 2. No `AMBIGUOUS` link was seen.
- A file is a node; there is no module node. External symbols have an empty `source_file`. No endpoint or entity marker (spec R-6).
- Counting only `EXTRACTED` drops a real C# cross-file call (`INFERRED`). One JS `INFERRED` link was wrong.
- `contains` and `method` links are `EXTRACTED`.

## Read in the installed source, not run
- `affected` prints 3 header lines plus one line per hit, with no cap.
- `explain` prints a header plus up to 20 connections.
- So the brief writer must cut the excerpt at 15 lines.

## Not measured
- The real line counts of `affected` and `explain`: the guard refused the command, and the unit retried it once in a changed form, which was also refused.
