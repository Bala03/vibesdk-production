/**
 * AI Provider Configuration System
 * Supports multiple AI providers with configurable base URLs and API keys
 */

export enum AIProvider {
    // Native providers
    OPENAI = 'openai',
    ANTHROPIC = 'anthropic',
    GOOGLE_AI_STUDIO = 'google-ai-studio',
    
    // Router providers
    OPENROUTER = 'openrouter',
    
    // Inference providers
    CEREBRAS = 'cerebras',
    GROQ = 'groq',
    TOGETHER = 'together',
    ANYSCALE = 'anyscale',
    PERPLEXITY = 'perplexity',
    FIREWORKS = 'fireworks',
    REPLICATE = 'replicate',
    DEEPINFRA = 'deepinfra',
    
    // Compatible providers
    OPENAI_COMPATIBLE = 'openai-compatible',
    ANTHROPIC_COMPATIBLE = 'anthropic-compatible',
    
    // Custom providers
    CUSTOM = 'custom',
}

export interface ProviderConfig {
    name: string;
    displayName: string;
    baseUrl: string;
    apiKeyEnvVar?: string;
    headers?: Record<string, string>;
    supportsStreaming?: boolean;
    supportsTools?: boolean;
    supportsStructuredOutput?: boolean;
    supportsVision?: boolean;
    isCompatible?: AIProvider; // For compatible providers
    requiresBaseUrl?: boolean; // For custom/compatible providers
}

export const PROVIDER_CONFIGS: Record<string, ProviderConfig> = {
    // Native providers
    [AIProvider.OPENAI]: {
        name: AIProvider.OPENAI,
        displayName: 'OpenAI',
        baseUrl: 'https://api.openai.com/v1',
        apiKeyEnvVar: 'OPENAI_API_KEY',
        supportsStreaming: true,
        supportsTools: true,
        supportsStructuredOutput: true,
        supportsVision: true,
    },
    [AIProvider.ANTHROPIC]: {
        name: AIProvider.ANTHROPIC,
        displayName: 'Anthropic',
        baseUrl: 'https://api.anthropic.com/v1',
        apiKeyEnvVar: 'ANTHROPIC_API_KEY',
        headers: {
            'anthropic-version': '2023-06-01',
        },
        supportsStreaming: true,
        supportsTools: true,
        supportsStructuredOutput: true,
        supportsVision: true,
    },
    [AIProvider.GOOGLE_AI_STUDIO]: {
        name: AIProvider.GOOGLE_AI_STUDIO,
        displayName: 'Google AI Studio',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        apiKeyEnvVar: 'GOOGLE_AI_STUDIO_API_KEY',
        supportsStreaming: true,
        supportsTools: true,
        supportsStructuredOutput: true,
        supportsVision: true,
    },
    
    // Router providers
    [AIProvider.OPENROUTER]: {
        name: AIProvider.OPENROUTER,
        displayName: 'OpenRouter',
        baseUrl: 'https://openrouter.ai/api/v1',
        apiKeyEnvVar: 'OPENROUTER_API_KEY',
        headers: {
            'HTTP-Referer': 'https://github.com/cloudflare/vibesdk',
            'X-Title': 'VibeSdk AI Agent',
        },
        supportsStreaming: true,
        supportsTools: true,
        supportsStructuredOutput: true,
        supportsVision: true,
    },
    
    // Inference providers
    [AIProvider.CEREBRAS]: {
        name: AIProvider.CEREBRAS,
        displayName: 'Cerebras',
        baseUrl: 'https://api.cerebras.ai/v1',
        apiKeyEnvVar: 'CEREBRAS_API_KEY',
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: false,
    },
    [AIProvider.GROQ]: {
        name: AIProvider.GROQ,
        displayName: 'Groq',
        baseUrl: 'https://api.groq.com/openai/v1',
        apiKeyEnvVar: 'GROQ_API_KEY',
        supportsStreaming: true,
        supportsTools: true,
        supportsStructuredOutput: false,
        supportsVision: false,
    },
    [AIProvider.TOGETHER]: {
        name: AIProvider.TOGETHER,
        displayName: 'Together AI',
        baseUrl: 'https://api.together.xyz/v1',
        apiKeyEnvVar: 'TOGETHER_API_KEY',
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: true,
    },
    [AIProvider.ANYSCALE]: {
        name: AIProvider.ANYSCALE,
        displayName: 'Anyscale',
        baseUrl: 'https://api.endpoints.anyscale.com/v1',
        apiKeyEnvVar: 'ANYSCALE_API_KEY',
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: false,
    },
    [AIProvider.PERPLEXITY]: {
        name: AIProvider.PERPLEXITY,
        displayName: 'Perplexity',
        baseUrl: 'https://api.perplexity.ai',
        apiKeyEnvVar: 'PERPLEXITY_API_KEY',
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: false,
    },
    [AIProvider.FIREWORKS]: {
        name: AIProvider.FIREWORKS,
        displayName: 'Fireworks AI',
        baseUrl: 'https://api.fireworks.ai/inference/v1',
        apiKeyEnvVar: 'FIREWORKS_API_KEY',
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: true,
    },
    [AIProvider.REPLICATE]: {
        name: AIProvider.REPLICATE,
        displayName: 'Replicate',
        baseUrl: 'https://openai-proxy.replicate.com/v1',
        apiKeyEnvVar: 'REPLICATE_API_KEY',
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: true,
    },
    [AIProvider.DEEPINFRA]: {
        name: AIProvider.DEEPINFRA,
        displayName: 'DeepInfra',
        baseUrl: 'https://api.deepinfra.com/v1/openai',
        apiKeyEnvVar: 'DEEPINFRA_API_KEY',
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: true,
    },
    
    // Compatible providers
    [AIProvider.OPENAI_COMPATIBLE]: {
        name: AIProvider.OPENAI_COMPATIBLE,
        displayName: 'OpenAI Compatible',
        baseUrl: '', // Will be provided by user
        isCompatible: AIProvider.OPENAI,
        requiresBaseUrl: true,
        supportsStreaming: true,
        supportsTools: true,
        supportsStructuredOutput: true,
        supportsVision: true,
    },
    [AIProvider.ANTHROPIC_COMPATIBLE]: {
        name: AIProvider.ANTHROPIC_COMPATIBLE,
        displayName: 'Anthropic Compatible',
        baseUrl: '', // Will be provided by user
        isCompatible: AIProvider.ANTHROPIC,
        requiresBaseUrl: true,
        headers: {
            'anthropic-version': '2023-06-01',
        },
        supportsStreaming: true,
        supportsTools: true,
        supportsStructuredOutput: true,
        supportsVision: true,
    },
    
    // Custom provider
    [AIProvider.CUSTOM]: {
        name: AIProvider.CUSTOM,
        displayName: 'Custom Provider',
        baseUrl: '', // Will be provided by user
        requiresBaseUrl: true,
        supportsStreaming: true,
        supportsTools: false,
        supportsStructuredOutput: false,
        supportsVision: false,
    },
};

/**
 * Get provider configuration
 */
export function getProviderConfig(provider: string): ProviderConfig | undefined {
    return PROVIDER_CONFIGS[provider];
}

/**
 * Check if provider requires custom base URL
 */
export function requiresCustomBaseUrl(provider: string): boolean {
    const config = getProviderConfig(provider);
    return config?.requiresBaseUrl || false;
}

/**
 * Get all available providers
 */
export function getAllProviders(): ProviderConfig[] {
    return Object.values(PROVIDER_CONFIGS);
}

/**
 * Get provider by model name
 * Model names are in format: provider/model-name
 */
export function getProviderFromModel(modelName: string): string {
    // Check for forced provider override [provider]model
    const overrideMatch = modelName.match(/\[(.*?)\]/);
    if (overrideMatch) {
        return overrideMatch[1];
    }
    
    // Extract provider from model name
    const parts = modelName.split('/');
    if (parts.length >= 2) {
        return parts[0];
    }
    
    // Default to openai if no provider specified
    return AIProvider.OPENAI;
}

/**
 * Build provider configuration for a model
 */
export interface ProviderConfiguration {
    baseUrl: string;
    apiKey: string;
    headers?: Record<string, string>;
    provider: string;
}

/**
 * Get the appropriate API key for a provider
 */
export async function getProviderApiKey(
    provider: string,
    env: Env,
    userId?: string,
    customProviders?: Map<string, { apiKey: string; baseUrl?: string }>
): Promise<string | null> {
    // First check custom providers
    if (customProviders?.has(provider)) {
        const customConfig = customProviders.get(provider);
        if (customConfig?.apiKey) {
            return customConfig.apiKey;
        }
    }
    
    // Then check environment variables
    const config = getProviderConfig(provider);
    if (config?.apiKeyEnvVar) {
        const envKey = config.apiKeyEnvVar as keyof Env;
        const apiKey = env[envKey] as string;
        if (apiKey && apiKey.trim() !== '' && apiKey.toLowerCase() !== 'none' && apiKey.toLowerCase() !== 'default') {
            return apiKey;
        }
    }
    
    // Fallback to gateway token if available
    if (env.CLOUDFLARE_AI_GATEWAY_TOKEN) {
        return env.CLOUDFLARE_AI_GATEWAY_TOKEN;
    }
    
    return null;
}

/**
 * Build full provider configuration
 */
export async function buildProviderConfiguration(
    modelName: string,
    env: Env,
    userId?: string,
    customProviders?: Map<string, { apiKey: string; baseUrl?: string }>
): Promise<ProviderConfiguration> {
    const provider = getProviderFromModel(modelName);
    const config = getProviderConfig(provider);
    
    if (!config) {
        throw new Error(`Unknown provider: ${provider}`);
    }
    
    // Get base URL (custom or default)
    let baseUrl = config.baseUrl;
    if (customProviders?.has(provider)) {
        const customConfig = customProviders.get(provider);
        if (customConfig?.baseUrl) {
            baseUrl = customConfig.baseUrl;
        }
    }
    
    // Handle Cloudflare AI Gateway if configured
    if (env.CLOUDFLARE_AI_GATEWAY_URL && 
        env.CLOUDFLARE_AI_GATEWAY_URL !== 'none' && 
        env.CLOUDFLARE_AI_GATEWAY_URL.trim() !== '') {
        try {
            const url = new URL(env.CLOUDFLARE_AI_GATEWAY_URL);
            if (url.protocol === 'http:' || url.protocol === 'https:') {
                const cleanPathname = url.pathname.replace(/\/$/, '');
                url.pathname = `${cleanPathname}/${provider}`;
                baseUrl = url.toString();
            }
        } catch (error) {
            console.warn(`Invalid CLOUDFLARE_AI_GATEWAY_URL: ${env.CLOUDFLARE_AI_GATEWAY_URL}`);
        }
    }
    
    // Get API key
    const apiKey = await getProviderApiKey(provider, env, userId, customProviders);
    if (!apiKey) {
        throw new Error(`No API key found for provider: ${provider}`);
    }
    
    return {
        baseUrl,
        apiKey,
        headers: config.headers,
        provider,
    };
}