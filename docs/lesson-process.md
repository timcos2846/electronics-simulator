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
- One question per level is only the minimum. A concept is taught when the learner has met it from
  several directions, so each page also has a **practice set**: at least four questions at every
  foundation level, from at least two angles per level. More is better.
- A **bench lesson** ends with a practice set too, and has one `explain` step: the learner writes the reason
  in their own words, then compares it with the main points. A step that asks for a number is `Work it out`.
- A **starter project** (`src/projects/`) is a bench lesson the learner wires by hand. It follows the same
  rules, and `npm run projects` must pass too.
- The **tube radio track** has practice as steps of its own (`practice(...)` in `src/radio/steps.js`), each
  right after the blocks it covers. Safety and the power supply come first.
- Order runs from remember to analyze. The levels are a guide to coverage, not a gate that locks
  learners out.

## Angles: many questions, not many copies

Tim (2026-12-24): "lots of questions to ask questions from differing angles and concepts so the student
really gets it". Changing the numbers does not make a new question. Each one should fail a learner who
only half understands. The angles, tagged `ang`:

| Level | Angles |
| --- | --- |
| `remember` | `term`: what a word means. `unit`: units, letters, prefixes. `fact`: a value or rule to know |
| `understand` | `why`: the reason. `predict`: what changes if. `mixup`: a common wrong idea. `picture`: match the everyday comparison |
| `apply` | `forward`: find the result. `backward`: given the result, find the part. `units`: convert or catch a unit slip. `choose`: pick a real part |
| `analyze` | `fault`: readings to cause. `compare`: two circuits that differ. `rule out`: what the readings exclude. `next test`: the most useful measurement. `block`: which section is at fault |

Practice sets live in `src/practice/`, one file per unit, built with `pick` and `num` from `make.js`:

- Write the right option first. The page shuffles them.
- Make each wrong option something a learner might really believe, and about as long as the right one.
- The hint points at the idea without giving the answer. The explanation says why the others fail.
- Use typed answers for calculations, so guessing does not work.
- Ask only what the page teaches, or what follows from it.

## Steps for a new or revised unit

1. **Write the objectives first**, one per foundation level, each starting with a verb the app can check
   ("choose a resistor for a 10 mA LED", not "know about resistors").
2. **Decide the evidence** for each objective, using the table above.
3. **Write the pages** to serve those objectives. Cut what serves none, or move it to "Go deeper".
4. **Write the questions and the practice set**, and give each one its `lv`. Practice also needs `ang`.
5. **Write feedback** that says why, not only right or wrong. For `analyze`, show how each reading
   rules the other causes out.
6. **Run `npm run bloom`.** It must pass without adding to `scripts/bloom-gaps.json`.
7. **Put the objectives in the pull request**, so Tim can review the teaching before the wording.

The standing rules still hold: assume no prior knowledge, define each term at first use, American
terms, one block at a time, safety first on anything above 30 V.

## Ranks

Learners move from Rookie to Apprentice to Journeyman, with three levels in each. Master is shown as coming later,
because it needs evaluate and create. There is one rank for everything (Tim, 2026-12-31: "I want them to learn it
all"), so tubes are required, and high-voltage safety comes before the rest of the tube work.

| Rank | Proves | Practice it asks for |
| --- | --- | --- |
| Rookie | knows the parts and can explain them | `remember` and `understand` on "Meet the parts" |
| Apprentice | can wire it and work out the numbers | `apply` on the same pages, the bench lessons, the starter projects, "Getting real" (all four levels), high-voltage safety |
| Journeyman | can find what is wrong | `analyze` on the same pages, all of "How circuits work", the rest of the tube radio track |

- The ladder is in `src/ranks/ladder.js`. A new page in an existing "How circuits work" group, or a new step in the
  radio track, joins it by itself. Add a new parts page, circuits group, bench lesson or project by hand.
- A rank ends with a trade test (`src/ranks/tests.js`): no hints, and a wrong answer ends the try. Retries are unlimited.
- The rank never locks a lesson, and a level once earned is never taken away.
- Practice is saved by the wording of the question. Rewording one asks learners to answer it again.
- Run `npm run ranks`. It fails if anything in the app is missing from the ladder.

## The check

`npm run bloom` prints units against levels. It fails on an untagged item or a new gap. Gaps from
before this process are listed in `scripts/bloom-gaps.json`. Delete an entry when you close it; never
add one to get a pass. The check sees that a level is present. It cannot tell whether a question is
good, or whether its tag is honest: that is what step 7 is for.

Tags live beside the content: `check[].lv` in `src/basics/content.js` and `src/circuits/content.js`,
`steps[].lv` in `src/circuit/lessons.js`, and `lv` on each step in `src/radio/steps.js` (the highest
level that step asks for). Learners see
plain names for the levels in Practice: Know it, Explain it, Work it out, Find the cause.
