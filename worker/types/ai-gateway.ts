/**
 * AI Gateway Provider Types
 * These are providers that can be used with Cloudflare AI Gateway
 */

export type AIGatewayProviders = 
    | 'openai'
    | 'anthropic'
    | 'google-ai-studio'
    | 'openrouter'
    | 'groq'
    | 'cerebras'
    | 'together'
    | 'anyscale'
    | 'perplexity'
    | 'fireworks'
    | 'replicate'
    | 'deepinfra'
    | 'openai-compatible'
    | 'anthropic-compatible'
    | 'custom';