import { plateExamples } from "./plate-examples";
import { rng, shuffle, type Round } from "./game";
import { plateDesign } from "./plate-designs";

// Presentation-only distractors: the original seeded plates, answers and scoring stay intact.
export function matchCountryOptions(round: Round): Round {
  const answer = plateExamples.find((entry) => entry.id === round.answer)!;
  const random = rng(`plate-options:${round.plate}`);
  const candidates = shuffle(plateExamples.filter((entry) => entry.id !== answer.id && plateDesign(entry)), random);
  function distance(entry: (typeof plateExamples)[number]) {
    return Number(entry.background !== answer.background) * 100
      + Number((entry.ink === "black") !== (answer.ink === "black")) * 20
      + Number(Boolean(entry.band) !== Boolean(answer.band)) * 4
      + Math.abs(entry.ratio - answer.ratio);
  }
  candidates.sort((a, b) => distance(a) - distance(b));
  return { ...round, options: shuffle([answer, ...candidates.slice(0, 3)], random) };
}
