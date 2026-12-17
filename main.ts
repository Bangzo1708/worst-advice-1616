// One Line: The Worst Advice You Ever Actually Followed
//
// The brief asks for exactly one line, at most 140 characters: the worst
// advice the writer genuinely followed, with the cost of following it
// visible in the same breath. Three candidate lines were drafted from
// three different angles (money/travel, work, do-it-yourself) so the
// final pick is a real choice rather than the first idea that showed up:
//
//   1. Money/travel - a father's hotel-saving tip that ends in a tow yard.
//   2. Work         - a manager's visibility tip that ends in front of HR.
//   3. DIY          - a video tutorial's confidence that ends in plumbing
//                     bills and water where water should never be.
//
// Each candidate is scored by hand against the judging criteria:
//   theme     - is it unmistakably one line about bad advice followed?
//   original  - is the angle fresh rather than a stock confession?
//   firstRead - does it land as funny / wince-worthy on the first read?
//   damage    - is the harm concrete (a number, a place, a consequence)?
//   rhythm    - punch and economy: few words, a turn at the end.
//
// The weighted total picks the winner deterministically. The travel line
// wins because the damage is priced twice (the saving and the ransom),
// the scene is instantly visual, and the closing image reframes the car
// as the bedroom the writer has to buy back.

import * as fs from "node:fs";
import * as path from "node:path";

interface Scores {
  theme: number;
  original: number;
  firstRead: number;
  damage: number;
  rhythm: number;
}

interface Candidate {
  angle: string;
  line: string;
  scores: Scores;
}

const MAX_LENGTH = 140;

const candidates: Candidate[] = [
  {
    angle: "money/travel",
    line:
      "'Hotels are a scam, sleep in your car,' Dad said; I saved $89 and woke up towed, paying $310 to get my bedroom back.",
    scores: { theme: 10, original: 9, firstRead: 10, damage: 10, rhythm: 9 },
  },
  {
    angle: "work",
    line:
      "'Reply-all so leadership sees you,' my manager said; leadership, HR, and 214 coworkers saw me call the budget fake.",
    scores: { theme: 10, original: 8, firstRead: 9, damage: 8, rhythm: 8 },
  },
  {
    angle: "do-it-yourself",
    line:
      "I followed a video titled 'Anyone can replumb a sink' and gained a ceiling shower plus a $1,900 invoice.",
    scores: { theme: 9, original: 8, firstRead: 9, damage: 9, rhythm: 9 },
  },
];

// First-read impact and concrete damage carry the most weight: a line
// that needs a second read, or whose cost stays vague, loses no matter
// how neatly it fits the theme.
const weights: Scores = {
  theme: 2,
  original: 2,
  firstRead: 3,
  damage: 3,
  rhythm: 2,
};

function totalScore(candidate: Candidate): number {
  const s = candidate.scores;
  return (
    s.theme * weights.theme +
    s.original * weights.original +
    s.firstRead * weights.firstRead +
    s.damage * weights.damage +
    s.rhythm * weights.rhythm
  );
}

function validateLine(line: string): void {
  if (line.length === 0) {
    throw new Error("entry line is empty");
  }
  if (line.length > MAX_LENGTH) {
    throw new Error(
      `entry line is ${line.length} characters, over the ${MAX_LENGTH} limit`,
    );
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line with no line breaks");
  }
  if (line.trim() !== line) {
    throw new Error("entry line must not have leading or trailing spaces");
  }
}

// Deterministic pick: highest weighted score wins; ties break toward the
// shorter line (better economy), then toward the earlier candidate, so
// repeated runs always produce byte-identical output.
function pickWinner(pool: Candidate[]): Candidate {
  if (pool.length === 0) {
    throw new Error("no candidates to choose from");
  }
  for (const candidate of pool) {
    validateLine(candidate.line);
  }
  const ranked = [...pool].sort((a, b) => {
    const byScore = totalScore(b) - totalScore(a);
    if (byScore !== 0) return byScore;
    const byLength = a.line.length - b.line.length;
    if (byLength !== 0) return byLength;
    return pool.indexOf(a) - pool.indexOf(b);
  });
  return ranked[0];
}

function main(): void {
  const winner = pickWinner(candidates);
  validateLine(winner.line);

  // OUTPUT_DIR exists only so the entry can be tested locally without
  // touching the grader's /output. In grading it is unset and the
  // default below is used.
  const outputDir = process.env.OUTPUT_DIR ?? "/output";
  const outputPath = path.join(outputDir, "entry.txt");

  // Never remove, recreate, or chmod the output directory itself: in the
  // grader it is a mounted volume owned by another user, and touching it
  // fails with EPERM/EBUSY. Only create it when it genuinely does not
  // exist yet (the local-test case).
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, winner.line + "\n", "utf8");

  // Chmod only the file we just created, never the directory, and treat
  // a failure as non-fatal: the content is what is judged.
  try {
    fs.chmodSync(outputPath, 0o644);
  } catch {
    // Ignore: some filesystems do not allow chmod at all.
  }

  console.log(
    `wrote ${winner.line.length}-character line (${winner.angle}, score ${totalScore(winner)}) to ${outputPath}`,
  );
}

main();
