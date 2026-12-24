# How lessons are built: Bloom's taxonomy

Every lesson, quiz, challenge and track follows the revised Bloom's taxonomy: remember, understand,
apply, analyze, evaluate, create. This applies to new lessons and to any lesson being revised.

**The scope now is the foundation: remember, understand, apply and analyze.** Tim deferred evaluate and
create to future projects (2026-12-24: "What I want is a solid foundation built"). Do not add evaluate
or create tasks unless he asks. Their definitions stay here for later.

## The levels, and what counts as evidence

| `lv` | The learner can | Evidence in the app |
| --- | --- | --- |
| `remember` | name a part, symbol, unit or fact | match, name or find it |
| `understand` | say why it works, or predict which way something moves | predict before trying, "why" question |
| `apply` | work out a value or carry out a procedure | calculate, wire it, reach a target, measure |
| `analyze` | break a circuit into blocks and trace a cause | hidden fault, compare readings, isolate a block |
| `evaluate` | judge between workable designs against stated needs | choose, then give the reason and the trade-off |
| `create` | design a circuit that meets a brief | build it in the sandbox and measure that it meets the brief |

Tag what the learner has to do, not the topic or the wording. A question titled "Explain" that asks
for a number is `apply`. A "why" question already answered word for word on the page is `remember`.
If the answer is one the learner has just been told, it cannot be `analyze`.

## Page and unit

- A **page** teaches one idea. It needs at least one `understand` and one `apply` question.
- A **unit** is a group of pages, one bench lesson, or one part of the radio track. It needs the
  four foundation levels: `remember`, `understand`, `apply` and `analyze`.
- Order runs from remember to analyze. The levels are a guide to coverage, not a gate that locks
  learners out.

## Steps for a new or revised unit

1. **Write the objectives first**, one per foundation level, each starting with a verb the app can check
   ("choose a resistor for a 10 mA LED", not "know about resistors").
2. **Decide the evidence** for each objective, using the table above.
3. **Write the pages** to serve those objectives. Cut what serves none, or move it to "Go deeper".
4. **Write the questions and tasks**, and give each one its `lv`.
5. **Write feedback** that says why, not only right or wrong. For `analyze`, show how each reading
   rules the other causes out.
6. **Run `npm run bloom`.** It must pass without adding to `scripts/bloom-gaps.json`.
7. **Put the objectives in the pull request**, so Tim can review the teaching before the wording.

The standing rules still hold: assume no prior knowledge, define each term at first use, American
terms, one block at a time, safety first on anything above 30 V.

## The check

`npm run bloom` prints units against levels. It fails on an untagged item or a new gap. Gaps from
before this process are listed in `scripts/bloom-gaps.json`. Delete an entry when you close it; never
add one to get a pass. The check sees that a level is present. It cannot tell whether a question is
good, or whether its tag is honest: that is what step 7 is for.

Tags live beside the content: `check[].lv` in `src/basics/content.js` and `src/circuits/content.js`,
`steps[].lv` in `src/circuit/lessons.js`, and `lv` on each step in `src/radio/steps.js` (the highest
level that step asks for). Learners do not see them.
