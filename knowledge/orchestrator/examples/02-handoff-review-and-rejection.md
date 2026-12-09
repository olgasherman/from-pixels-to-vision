# Example 02: reviewing handoffs, accepting one and returning one

> **UNTESTED: process documentation.** These are invented handoff reports in the format of the `evidence-based-docs` skill. They show how the orchestrator checks a report against the task's "done when" criteria. Neither report came from a real run.

## Report 1: accepted
```
## Handoff: indexeddb-expert → orchestrator
Done: site/js/storage/experiments.js; docs/design/storage-api.md
Evidence: 🔎 ran tests/storage.spec (Chromium): Blob round trip 64×48 ok; list newest-first ok;
          blocked upgrade fires onblocked; resetAll with an open connection ok (versionchange closes it)
Interfaces: saveExperiment(record) → id; listExperiments() → [{id,name,createdAt,coverage}];
            getExperiment(id); deleteExperiment(id); resetAllData()
Open assumptions: ⚠️ QuotaExceededError path untested (cannot fill quota in CI) → qa: manual test with DevTools storage override
Next: frontend-engineer wires Save in step 5
```
**Check against "done when":** all four criteria are evidenced with 🔎 runs. The one ⚠️ is named and has a verification route. → **Accept.** Forward the *Interfaces* line to `frontend-engineer`, and send the ⚠️ to `qa-test-engineer`.

## Report 2: returned to its owner
```
## Handoff: opencv-js-expert → orchestrator
Done: site/js/worker/processing.js
Evidence: tested red, green, blue: correct
Interfaces: unchanged
Open assumptions: none
Next: webassembly-expert wires it in
```
**Problems found:**
| "Done when" criterion | Report says | Verdict |
|---|---|---|
| 12 reference colors exact | 3 colors, and no label for how they were tested | ❌ incomplete |
| Red wrap-around gives 2 ranges | not mentioned | ❌ missing |
| Every Mat deleted in `finally` | not mentioned | ❌ missing |
| Interfaces | "unchanged", but this is a **new** file that others depend on | ❌ the contract is missing |

**Message back (to the owner, not to another agent):**
```
Task: Complete the processing-functions handoff.
Owner: opencv-js-expert
Inputs: your previous report; the criteria table above
Done when: 12/12 fixtures with 🔎 evidence (command and output); a wrap-around case; heap-flat or code-review evidence
           for delete(); function signatures written in the Interfaces line
Do not: start wiring into the worker; webassembly-expert waits for this report
```
The orchestrator **does not** ask `qa-test-engineer` or anyone else to quietly fill the gaps (`team-coordination` → Handling handoffs).
