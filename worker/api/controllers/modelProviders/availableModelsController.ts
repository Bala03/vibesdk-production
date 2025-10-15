/**
 * Available Models Controller
 * Handles fetching available models for providers
 */

import { BaseController } from '../baseController';
import { RouteContext } from '../../types/route-context';
import { ApiResponse, ControllerResponse } from '../types';
import { ModelRegistry, ModelInfo } from '../../../agents/inferutils/model-registry';
import { getAllProviders, AIProvider } from '../../../agents/inferutils/providers';
import { ModelProvidersService } from '../../../database/services/ModelProvidersService';
import { SecretsService } from '../../../database/services/SecretsService';
import { createLogger } from '../../../logger';

export interface ProviderModelsData {
    provider: string;
    displayName: string;
    models: ModelInfo[];
    isConfigured: boolean;
    isCustom?: boolean;
}

export interface AvailableModelsData {
    providers: ProviderModelsData[];
    totalModels: number;
}

export class AvailableModelsController extends BaseController {
    static logger = createLogger('AvailableModelsController');

    /**
     * Get all available models across all configured providers
     */
    static async getAvailableModels(
        _request: Request, 
        env: Env, 
        _ctx: ExecutionContext, 
        context: RouteContext
    ): Promise<ControllerResponse<ApiResponse<AvailableModelsData>>> {
        try {
            const user = context.user!;
            const modelRegistry = new ModelRegistry(env);
            const modelProvidersService = new ModelProvidersService(env);
            const secretsService = new SecretsService(env);
            
            // Get user's custom providers
            const userProviders = await modelProvidersService.getUserProviders(user.id);
            const customProviders = new Map<string, { apiKey: string; baseUrl?: string }>();
            
            for (const provider of userProviders) {
                if (provider.isActive && provider.secretId) {
                    const apiKey = await secretsService.getSecretValue(user.id, provider.secretId);
                    if (apiKey) {
                        customProviders.set(provider.providerType, {
                            apiKey,
                            baseUrl: provider.baseUrl
                        });
                    }
                }
            }
            
            // Get user API keys from secrets
            const userApiKeys = new Map<string, string>();
            const userSecrets = await secretsService.getUserBYOKKeysMap(user.id);
            for (const [provider, apiKey] of userSecrets) {
                userApiKeys.set(provider, apiKey);
            }
            
            // Get all available models
            const allModels = await modelRegistry.getAllAvailableModels(userApiKeys, customProviders);
            
            // Build response with provider information
            const providers: ProviderModelsData[] = [];
            const allProviderConfigs = getAllProviders();
            
            for (const config of allProviderConfigs) {
                const models = allModels.get(config.name) || [];
                const isConfigured = userApiKeys.has(config.name) || 
                                   customProviders.has(config.name) ||
                                   (config.apiKeyEnvVar && env[config.apiKeyEnvVar as keyof Env]);
                
                // Check if this is a user's custom provider
                const customProvider = userProviders.find(p => 
                    p.providerType === config.name && p.isActive
                );
                
                providers.push({
                    provider: config.name,
                    displayName: customProvider?.name || config.displayName,
                    models,
                    isConfigured: !!isConfigured,
                    isCustom: !!customProvider
                });
            }
            
            // Add any additional custom providers not in the standard list
            for (const provider of userProviders) {
                if (provider.isActive && !providers.find(p => p.provider === provider.providerType)) {
                    const models = await modelRegistry.getModelsForProvider(
                        provider.providerType,
                        await secretsService.getSecretValue(user.id, provider.secretId!) || '',
                        provider.baseUrl
                    );
                    
                    providers.push({
                        provider: provider.providerType,
                        displayName: provider.name,
                        models,
                        isConfigured: true,
                        isCustom: true
                    });
                }
            }
            
            // Sort providers by configured status and name
            providers.sort((a, b) => {
                if (a.isConfigured !== b.isConfigured) {
                    return a.isConfigured ? -1 : 1;
                }
                return a.displayName.localeCompare(b.displayName);
            });
            
            const totalModels = providers.reduce((sum, p) => sum + p.models.length, 0);
            
            return AvailableModelsController.createSuccessResponse({
                providers,
                totalModels
            });
        } catch (error) {
            this.logger.error('Error getting available models:', error);
            return AvailableModelsController.createErrorResponse<AvailableModelsData>(
                'Failed to get available models', 
                500
            );
        }
    }
    
    /**
     * Refresh models for a specific provider
     */
    static async refreshProviderModels(
        request: Request, 
        env: Env, 
        _ctx: ExecutionContext, 
        context: RouteContext
    ): Promise<ControllerResponse<ApiResponse<ProviderModelsData>>> {
        try {
            const user = context.user!;
            const url = new URL(request.url);
            const provider = url.pathname.split('/').pop();
            
            if (!provider) {
                return AvailableModelsController.createErrorResponse<ProviderModelsData>(
                    'Provider is required', 
                    400
                );
            }
            
            const modelRegistry = new ModelRegistry(env);
            const modelProvidersService = new ModelProvidersService(env);
            const secretsService = new SecretsService(env);
            
            // Check if it's a custom provider
            const customProvider = await modelProvidersService.getProviderByName(user.id, provider);
            let apiKey: string | null = null;
            let baseUrl: string | undefined;
            
            if (customProvider && customProvider.secretId) {
                apiKey = await secretsService.getSecretValue(user.id, customProvider.secretId);
                baseUrl = customProvider.baseUrl;
            } else {
                // Check user secrets
                const userSecrets = await secretsService.getUserBYOKKeysMap(user.id);
                apiKey = userSecrets.get(provider) || null;
                
                // Check environment
                if (!apiKey) {
                    const providerConfig = getAllProviders().find(p => p.name === provider);
                    if (providerConfig?.apiKeyEnvVar) {
                        apiKey = env[providerConfig.apiKeyEnvVar as keyof Env] as string;
                    }
                }
            }
            
            if (!apiKey) {
                return AvailableModelsController.createErrorResponse<ProviderModelsData>(
                    'Provider not configured', 
                    400
                );
            }
            
            // Fetch models with force refresh
            const models = await modelRegistry.getModelsForProvider(provider, apiKey, baseUrl, true);
            
            // Update custom provider's model cache if applicable
            if (customProvider) {
                await modelProvidersService.updateProvider(user.id, customProvider.id, {
                    availableModels: models.map(m => m.id),
                    modelsLastFetched: new Date()
                });
            }
            
            const providerConfig = getAllProviders().find(p => p.name === provider);
            
            return AvailableModelsController.createSuccessResponse({
                provider,
                displayName: customProvider?.name || providerConfig?.displayName || provider,
                models,
                isConfigured: true,
                isCustom: !!customProvider
            });
        } catch (error) {
            this.logger.error('Error refreshing provider models:', error);
            return AvailableModelsController.createErrorResponse<ProviderModelsData>(
                'Failed to refresh provider models', 
                500
            );
        }
    }
}