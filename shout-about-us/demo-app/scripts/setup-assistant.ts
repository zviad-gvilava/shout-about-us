/**
 * Creates the assistant's agent and environment once, or updates the agent when they already exist,
 * and saves their ids to .env.local. Run with: npm run setup:assistant
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { agentDefinition, environmentDefinition } from "../src/lib/assistant/definition";

const ENV_FILE = ".env.local";
const AGENT_KEY = "ASSISTANT_AGENT_ID";
const ENVIRONMENT_KEY = "ASSISTANT_ENVIRONMENT_ID";

function readEnvFile(): Map<string, string> {
  const values = new Map<string, string>();
  if (!existsSync(ENV_FILE)) return values;
  for (const line of readFileSync(ENV_FILE, "utf8").split("\n")) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match) values.set(match[1], match[2]);
  }
  return values;
}

function saveEnvValues(updates: Record<string, string>) {
  const lines = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8").split("\n").filter(Boolean) : [];
  const kept = lines.filter((line) => !Object.keys(updates).some((key) => line.startsWith(`${key}=`)));
  const added = Object.entries(updates).map(([key, value]) => `${key}=${value}`);
  writeFileSync(ENV_FILE, `${[...kept, ...added].join("\n")}\n`);
}

async function ensureEnvironment(client: Anthropic, existingId: string | undefined): Promise<string> {
  if (existingId) return existingId;
  const environment = await client.beta.environments.create(environmentDefinition);
  console.log(`Created environment ${environment.id}`);
  return environment.id;
}

async function upsertAgent(client: Anthropic, existingId: string | undefined): Promise<string> {
  if (!existingId) {
    const agent = await client.beta.agents.create(agentDefinition);
    console.log(`Created agent ${agent.id}`);
    return agent.id;
  }
  const current = await client.beta.agents.retrieve(existingId);
  const agent = await client.beta.agents.update(existingId, { ...agentDefinition, version: current.version });
  console.log(`Updated agent ${agent.id} to version ${agent.version}`);
  return agent.id;
}

async function main() {
  const env = readEnvFile();
  const client = new Anthropic();
  const environmentId = await ensureEnvironment(client, env.get(ENVIRONMENT_KEY));
  const agentId = await upsertAgent(client, env.get(AGENT_KEY));
  saveEnvValues({ [ENVIRONMENT_KEY]: environmentId, [AGENT_KEY]: agentId });
  console.log(`Saved ids to ${ENV_FILE}. Restart the dev server to use the assistant.`);
}

main().catch((error: unknown) => {
  const status = error instanceof Anthropic.APIError ? error.status : undefined;
  const hint =
    status === 401 || status === 403
      ? "Claude sign-in failed. Run `ant auth login` (or set ANTHROPIC_API_KEY) and try again."
      : "Setup failed. Check your connection and try again.";
  console.error(hint);
  if (error instanceof Error) console.error(`Details: ${error.message}`);
  process.exitCode = 1;
});
