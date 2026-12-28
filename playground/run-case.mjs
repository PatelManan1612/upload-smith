import { buildConfig, runCase } from "../website/src/app/api/playground/runner.mjs";

export { buildConfig, runCase };

if (process.argv[1] && process.argv[1].endsWith("run-case.mjs")) {
  const raw = process.argv[2] || "{}";
  const input = JSON.parse(raw);
  const output = await runCase(input);
  console.log(JSON.stringify(output, null, 2));
}
