import {
  type ProviderName,
  type ModelInfo,
  anthropicModels,
  bedrockModels,
  deepSeekModels,
  geminiModels,
  mistralModels,
  openAiNativeModels,
  openAiCodexModels,
  vertexModels,
  minimaxModels,
} from "@roo-code/types"

export const MODELS_BY_PROVIDER: Partial<Record<ProviderName, Record<string, ModelInfo>>> = {
  anthropic: anthropicModels,
  bedrock: bedrockModels,
  deepseek: deepSeekModels,
  gemini: geminiModels,
  mistral: mistralModels,
  "openai-native": openAiNativeModels,
  "openai-codex": openAiCodexModels,
  vertex: vertexModels,
  minimax: minimaxModels,
}

export const PROVIDERS = [
  { value: "openrouter", label: "OpenRouter", proxy: false },
  { value: "anthropic", label: "Anthropic", proxy: false },
  { value: "gemini", label: "Google Gemini", proxy: false },
  { value: "deepseek", label: "DeepSeek", proxy: false },
  { value: "openai-native", label: "OpenAI", proxy: false },
  { value: "openai-codex", label: "OpenAI - ChatGPT Plus/Pro", proxy: false },
  { value: "openai", label: "OpenAI Compatible", proxy: true },
  { value: "vertex", label: "GCP Vertex AI", proxy: false },
  { value: "bedrock", label: "Amazon Bedrock", proxy: false },
  { value: "mistral", label: "Mistral", proxy: false },
  { value: "lmstudio", label: "LM Studio", proxy: true },
  { value: "ollama", label: "Ollama", proxy: true },
  { value: "requesty", label: "Requesty", proxy: false },
  { value: "litellm", label: "LiteLLM", proxy: true },
  { value: "vercel-ai-gateway", label: "Vercel AI Gateway", proxy: false },
  { value: "minimax", label: "MiniMax", proxy: false },
].sort((a, b) => a.label.localeCompare(b.label))
