import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const [nodeEnv, command, ...args] = process.argv.slice(2);

if (!nodeEnv || !command) {
  console.error("Usage: node scripts/run-with-env.mjs <environment> <command> [...args]");
  process.exit(1);
}

const executable = process.platform === "win32" && command === "tsx"
  ? process.execPath
  : command;
const commandArgs = executable === process.execPath && command === "tsx"
  ? [fileURLToPath(import.meta.resolve("tsx/cli")), ...args]
  : args;

const child = spawn(executable, commandArgs, {
  env: { ...process.env, NODE_ENV: nodeEnv },
  stdio: "inherit",
});

child.on("error", (error) => {
  console.error(`Could not start ${command}: ${error.message}`);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
