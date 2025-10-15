/**
 * Model Registry - Manages available models for each provider
 * Supports dynamic model fetching and caching
 */

import { AIProvider, getProviderConfig, ProviderConfig } from './providers';

export interface ModelInfo {
    id: string;
    name: string;
    displayName?: string;
    description?: string;
    contextWindow?: number;
    maxOutputTokens?: number;
    supportsFunctions?: boolean;
    supportsVision?: boolean;
    supportsStreaming?: boolean;
    pricing?: {
        inputPer1MTokens?: number;
        outputPer1MTokens?: number;
    };
}

export interface ProviderModels {
    provider: string;
    models: ModelInfo[];
    lastUpdated: Date;
}

// Static model definitions for providers that don't have a models endpoint
export const STATIC_PROVIDER_MODELS: Record<string, ModelInfo[]> = {
    [AIProvider.OPENAI]: [
        {
            id: 'gpt-4-turbo-preview',
            name: 'gpt-4-turbo-preview',
            displayName: 'GPT-4 Turbo Preview',
            description: 'Latest GPT-4 Turbo model with vision capabilities',
            contextWindow: 128000,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
        {
            id: 'gpt-4-turbo',
            name: 'gpt-4-turbo',
            displayName: 'GPT-4 Turbo',
            description: 'GPT-4 Turbo with 128k context',
            contextWindow: 128000,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
        {
            id: 'gpt-4',
            name: 'gpt-4',
            displayName: 'GPT-4',
            description: 'Standard GPT-4 model',
            contextWindow: 8192,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'gpt-4-32k',
            name: 'gpt-4-32k',
            displayName: 'GPT-4 32K',
            description: 'GPT-4 with 32k context',
            contextWindow: 32768,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'gpt-3.5-turbo',
            name: 'gpt-3.5-turbo',
            displayName: 'GPT-3.5 Turbo',
            description: 'Fast and efficient model',
            contextWindow: 16385,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'gpt-3.5-turbo-16k',
            name: 'gpt-3.5-turbo-16k',
            displayName: 'GPT-3.5 Turbo 16K',
            description: 'GPT-3.5 Turbo with 16k context',
            contextWindow: 16385,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
    ],
    [AIProvider.ANTHROPIC]: [
        {
            id: 'claude-3-opus-20240229',
            name: 'claude-3-opus-20240229',
            displayName: 'Claude 3 Opus',
            description: 'Most capable Claude model',
            contextWindow: 200000,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
        {
            id: 'claude-3-sonnet-20240229',
            name: 'claude-3-sonnet-20240229',
            displayName: 'Claude 3 Sonnet',
            description: 'Balanced performance and speed',
            contextWindow: 200000,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
        {
            id: 'claude-3-haiku-20240307',
            name: 'claude-3-haiku-20240307',
            displayName: 'Claude 3 Haiku',
            description: 'Fast and efficient',
            contextWindow: 200000,
            maxOutputTokens: 4096,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
        {
            id: 'claude-2.1',
            name: 'claude-2.1',
            displayName: 'Claude 2.1',
            description: 'Previous generation Claude',
            contextWindow: 200000,
            maxOutputTokens: 4096,
            supportsFunctions: false,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'claude-2.0',
            name: 'claude-2.0',
            displayName: 'Claude 2.0',
            description: 'Previous generation Claude',
            contextWindow: 100000,
            maxOutputTokens: 4096,
            supportsFunctions: false,
            supportsVision: false,
            supportsStreaming: true,
        },
    ],
    [AIProvider.GOOGLE_AI_STUDIO]: [
        {
            id: 'gemini-1.5-pro',
            name: 'gemini-1.5-pro',
            displayName: 'Gemini 1.5 Pro',
            description: 'Most capable Gemini model with large context',
            contextWindow: 1048576,
            maxOutputTokens: 8192,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
        {
            id: 'gemini-1.5-flash',
            name: 'gemini-1.5-flash',
            displayName: 'Gemini 1.5 Flash',
            description: 'Fast and efficient Gemini model',
            contextWindow: 1048576,
            maxOutputTokens: 8192,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
        {
            id: 'gemini-pro',
            name: 'gemini-pro',
            displayName: 'Gemini Pro',
            description: 'Balanced Gemini model',
            contextWindow: 32768,
            maxOutputTokens: 8192,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'gemini-pro-vision',
            name: 'gemini-pro-vision',
            displayName: 'Gemini Pro Vision',
            description: 'Gemini Pro with vision capabilities',
            contextWindow: 32768,
            maxOutputTokens: 8192,
            supportsFunctions: true,
            supportsVision: true,
            supportsStreaming: true,
        },
    ],
    [AIProvider.GROQ]: [
        {
            id: 'llama-3.1-70b-versatile',
            name: 'llama-3.1-70b-versatile',
            displayName: 'Llama 3.1 70B',
            description: 'Fast Llama 3.1 70B model',
            contextWindow: 131072,
            maxOutputTokens: 8192,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'llama-3.1-8b-instant',
            name: 'llama-3.1-8b-instant',
            displayName: 'Llama 3.1 8B',
            description: 'Ultra-fast Llama 3.1 8B model',
            contextWindow: 131072,
            maxOutputTokens: 8192,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'mixtral-8x7b-32768',
            name: 'mixtral-8x7b-32768',
            displayName: 'Mixtral 8x7B',
            description: 'Fast Mixtral model',
            contextWindow: 32768,
            maxOutputTokens: 32768,
            supportsFunctions: true,
            supportsVision: false,
            supportsStreaming: true,
        },
    ],
    [AIProvider.CEREBRAS]: [
        {
            id: 'llama3.1-70b',
            name: 'llama3.1-70b',
            displayName: 'Llama 3.1 70B',
            description: 'Extremely fast Llama 3.1 70B',
            contextWindow: 8192,
            maxOutputTokens: 8192,
            supportsFunctions: false,
            supportsVision: false,
            supportsStreaming: true,
        },
        {
            id: 'llama3.1-8b',
            name: 'llama3.1-8b',
            displayName: 'Llama 3.1 8B',
            description: 'Extremely fast Llama 3.1 8B',
            contextWindow: 8192,
            maxOutputTokens: 8192,
            supportsFunctions: false,
            supportsVision: false,
            supportsStreaming: true,
        },
    ],
};

/**
 * Model fetcher interface
 */
export interface ModelFetcher {
    fetchModels(config: ProviderConfig, apiKey: string, baseUrl?: string): Promise<ModelInfo[]>;
}

/**
 * OpenAI-compatible model fetcher
 */
export class OpenAIModelFetcher implements ModelFetcher {
    async fetchModels(config: ProviderConfig, apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
        const url = `${baseUrl || config.baseUrl}/models`;
        
        try {
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    ...config.headers,
                },
            });
            
            if (!response.ok) {
                throw new Error(`Failed to fetch models: ${response.statusText}`);
            }
            
            const data = await response.json() as { data: Array<{ id: string; created: number; object: string }> };
            
            return data.data
                .filter(model => model.object === 'model')
                .map(model => ({
                    id: model.id,
                    name: model.id,
                    displayName: this.formatModelName(model.id),
                    supportsStreaming: true,
                }));
        } catch (error) {
            console.error(`Failed to fetch models from ${config.name}:`, error);
            // Return static models if available
            return STATIC_PROVIDER_MODELS[config.name] || [];
        }
    }
    
    private formatModelName(modelId: string): string {
        return modelId
            .split(/[-_]/)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }
}

/**
 * Anthropic model fetcher
 */
export class AnthropicModelFetcher implements ModelFetcher {
    async fetchModels(config: ProviderConfig, apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
        // Anthropic doesn't have a models endpoint, return static models
        return STATIC_PROVIDER_MODELS[AIProvider.ANTHROPIC] || [];
    }
}

/**
 * OpenRouter model fetcher
 */
export class OpenRouterModelFetcher implements ModelFetcher {
    async fetchModels(config: ProviderConfig, apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
        const url = `${baseUrl || config.baseUrl}/models`;
        
        try {
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    ...config.headers,
                },
            });
            
            if (!response.ok) {
                throw new Error(`Failed to fetch models: ${response.statusText}`);
            }
            
            const data = await response.json() as {
                data: Array<{
                    id: string;
                    name: string;
                    description?: string;
                    context_length?: number;
                    pricing?: {
                        prompt: string;
                        completion: string;
                    };
                    architecture?: {
                        modality?: string;
                    };
                }>
            };
            
            return data.data.map(model => ({
                id: model.id,
                name: model.id,
                displayName: model.name,
                description: model.description,
                contextWindow: model.context_length,
                supportsVision: model.architecture?.modality === 'multimodal',
                supportsStreaming: true,
                pricing: model.pricing ? {
                    inputPer1MTokens: parseFloat(model.pricing.prompt) * 1000000,
                    outputPer1MTokens: parseFloat(model.pricing.completion) * 1000000,
                } : undefined,
            }));
        } catch (error) {
            console.error(`Failed to fetch models from OpenRouter:`, error);
            return [];
        }
    }
}

/**
 * Model fetcher factory
 */
export class ModelFetcherFactory {
    private static fetchers: Map<string, ModelFetcher> = new Map([
        [AIProvider.OPENAI, new OpenAIModelFetcher()],
        [AIProvider.ANTHROPIC, new AnthropicModelFetcher()],
        [AIProvider.OPENROUTER, new OpenRouterModelFetcher()],
        [AIProvider.GROQ, new OpenAIModelFetcher()],
        [AIProvider.CEREBRAS, new OpenAIModelFetcher()],
        [AIProvider.TOGETHER, new OpenAIModelFetcher()],
        [AIProvider.ANYSCALE, new OpenAIModelFetcher()],
        [AIProvider.FIREWORKS, new OpenAIModelFetcher()],
        [AIProvider.DEEPINFRA, new OpenAIModelFetcher()],
        [AIProvider.OPENAI_COMPATIBLE, new OpenAIModelFetcher()],
        [AIProvider.ANTHROPIC_COMPATIBLE, new AnthropicModelFetcher()],
        [AIProvider.CUSTOM, new OpenAIModelFetcher()],
    ]);
    
    static getFetcher(provider: string): ModelFetcher {
        return this.fetchers.get(provider) || new OpenAIModelFetcher();
    }
}

/**
 * Model registry class
 */
export class ModelRegistry {
    private cache: Map<string, ProviderModels> = new Map();
    private cacheTimeout = 3600000; // 1 hour
    
    constructor(private env: Env) {}
    
    /**
     * Get available models for a provider
     */
    async getModelsForProvider(
        provider: string,
        apiKey: string,
        baseUrl?: string,
        forceRefresh = false
    ): Promise<ModelInfo[]> {
        const cacheKey = `${provider}:${baseUrl || 'default'}`;
        
        // Check cache
        if (!forceRefresh) {
            const cached = this.cache.get(cacheKey);
            if (cached && (Date.now() - cached.lastUpdated.getTime()) < this.cacheTimeout) {
                return cached.models;
            }
        }
        
        // Get provider config
        const config = getProviderConfig(provider);
        if (!config) {
            throw new Error(`Unknown provider: ${provider}`);
        }
        
        // Fetch models
        const fetcher = ModelFetcherFactory.getFetcher(provider);
        const models = await fetcher.fetchModels(config, apiKey, baseUrl);
        
        // Update cache
        this.cache.set(cacheKey, {
            provider,
            models,
            lastUpdated: new Date(),
        });
        
        return models;
    }
    
    /**
     * Get all available models across all configured providers
     */
    async getAllAvailableModels(
        userApiKeys: Map<string, string>,
        customProviders?: Map<string, { apiKey: string; baseUrl?: string }>
    ): Promise<Map<string, ModelInfo[]>> {
        const result = new Map<string, ModelInfo[]>();
        
        // Check each provider
        for (const [provider, config] of Object.entries(getProviderConfig)) {
            let apiKey: string | undefined;
            let baseUrl: string | undefined;
            
            // Check custom providers first
            if (customProviders?.has(provider)) {
                const custom = customProviders.get(provider);
                apiKey = custom?.apiKey;
                baseUrl = custom?.baseUrl;
            }
            
            // Then check user API keys
            if (!apiKey && userApiKeys.has(provider)) {
                apiKey = userApiKeys.get(provider);
            }
            
            // Finally check environment
            if (!apiKey && config?.apiKeyEnvVar) {
                const envKey = config.apiKeyEnvVar as keyof Env;
                apiKey = this.env[envKey] as string;
            }
            
            if (apiKey) {
                try {
                    const models = await this.getModelsForProvider(provider, apiKey, baseUrl);
                    if (models.length > 0) {
                        result.set(provider, models);
                    }
                } catch (error) {
                    console.error(`Failed to get models for ${provider}:`, error);
                }
            }
        }
        
        return result;
    }
    
    /**
     * Search for a specific model across all providers
     */
    async findModel(
        modelName: string,
        userApiKeys: Map<string, string>,
        customProviders?: Map<string, { apiKey: string; baseUrl?: string }>
    ): Promise<{ provider: string; model: ModelInfo } | null> {
        const allModels = await this.getAllAvailableModels(userApiKeys, customProviders);
        
        for (const [provider, models] of allModels) {
            const model = models.find(m => 
                m.id === modelName || 
                m.name === modelName ||
                `${provider}/${m.id}` === modelName
            );
            
            if (model) {
                return { provider, model };
            }
        }
        
        return null;
    }
    
    /**
     * Validate if a model exists for a provider
     */
    async validateModel(
        provider: string,
        modelName: string,
        apiKey: string,
        baseUrl?: string
    ): Promise<boolean> {
        try {
            const models = await this.getModelsForProvider(provider, apiKey, baseUrl);
            return models.some(m => m.id === modelName || m.name === modelName);
        } catch (error) {
            console.error(`Failed to validate model ${modelName} for ${provider}:`, error);
            return false;
        }
    }
}