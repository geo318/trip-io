import { guideProblems, guideSchema } from "../../src/domain/guides/guide.ts";

// One route guide against its shape and its own rules, while it is being
// written: node scripts/dev/check-guide.ts src/domain/guides/<slug>.ts

const path = process.argv[2];
if (!path) throw new Error("Say which guide: src/domain/guides/<slug>.ts");
const { guide } = await import(new URL(path, `file://${process.cwd()}/`).href);
const parsed = guideSchema.safeParse(guide);
const problems = parsed.success
  ? guideProblems(parsed.data)
  : parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
console.log(problems.length ? problems.join("\n") : "This guide is sound.");
process.exit(problems.length ? 1 : 0);
