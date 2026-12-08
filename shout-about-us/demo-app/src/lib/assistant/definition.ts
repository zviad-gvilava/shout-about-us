import type Anthropic from "@anthropic-ai/sdk";

type AgentParams = Anthropic.Beta.AgentCreateParams;
type EnvironmentParams = Anthropic.Beta.EnvironmentCreateParams;

export const DOCS_MCP_SERVER = "shout-about-us-docs";

// Read-only tools of the vendor's docs server. Its `execute-request` tool can call the live API, so it stays off.
const DOCS_TOOLS = ["list-endpoints", "get-endpoint", "search-endpoints", "search", "fetch"];

export const CUSTOM_TOOLS = {
  listReviews: "list_reviews",
  getReview: "get_review",
} as const;

const SYSTEM_PROMPT = `You help the staff of one restaurant location answer questions about their online reviews and about the review platform they use.

You have two sources:
- The review tools (list_reviews, get_review) read this location's reviews: rating, text, site, date and reply state.
- The vendor's documentation server explains how the platform works: reply rules per review site, limits, endpoints.

Answer in short, plain language for a non-technical manager. When you quote a rule or limit, say which source it came from. If the sources don't answer the question, say so rather than guessing.

You can read, but you can't post, edit or delete anything. If someone asks you to reply to a review, draft the text and tell them to paste it into the inbox, where a person approves it.`;

export const agentDefinition = {
  name: "Review inbox assistant",
  description: "Answers questions about one location's reviews and the review platform's documentation. Read-only.",
  model: { id: "claude-opus-5-5", effort: "medium" },
  system: SYSTEM_PROMPT,
  mcp_servers: [{ type: "url", name: DOCS_MCP_SERVER, url: "https://docs.shoutaboutus.com/mcp" }],
  tools: [
    { type: "agent_toolset_20260401", default_config: { enabled: false } },
    {
      type: "mcp_toolset",
      mcp_server_name: DOCS_MCP_SERVER,
      default_config: { enabled: false },
      configs: DOCS_TOOLS.map((name) => ({ name, enabled: true, permission_policy: { type: "always_allow" } })),
    },
    {
      type: "custom",
      name: CUSTOM_TOOLS.listReviews,
      description:
        "List this location's reviews, newest first, 25 per page. Returns each review's id, site, reviewer, rating, date, text, reply state and whether a reply is still possible, plus the page count.",
      input_schema: {
        type: "object",
        properties: { page: { type: "integer", minimum: 1, description: "Page number, starting at 1." } },
      },
    },
    {
      type: "custom",
      name: CUSTOM_TOOLS.getReview,
      description: "Get one review with its full reply and the reply rules of its review site.",
      input_schema: {
        type: "object",
        properties: { review_id: { type: "integer", description: "The review id from list_reviews." } },
        required: ["review_id"],
      },
    },
  ],
} satisfies AgentParams;

export const environmentDefinition = {
  name: "review-inbox-assistant",
  config: { type: "cloud", networking: { type: "limited", allow_mcp_servers: true } },
} satisfies EnvironmentParams;
