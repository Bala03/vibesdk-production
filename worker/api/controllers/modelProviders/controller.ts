/**
 * Model Providers Controller
 * Handles CRUD operations for user custom model providers
 */

import { BaseController } from '../baseController';
import { RouteContext } from '../../types/route-context';
import { ApiResponse, ControllerResponse } from '../types';
import { SecretsService } from '../../../database/services/SecretsService';
import { ModelProvidersService } from '../../../database/services/ModelProvidersService';
import { z } from 'zod';
import {
    ModelProvidersListData,
    ModelProviderData,
    ModelProviderCreateData,
    ModelProviderUpdateData,
    ModelProviderDeleteData,
    ModelProviderTestData,
    CreateProviderRequest,
    UpdateProviderRequest,
    TestProviderRequest
} from './types';
import { createLogger } from '../../../logger';
import { ModelRegistry } from '../../../agents/inferutils/model-registry';
import { AIProvider, getProviderConfig } from '../../../agents/inferutils/providers';

// Validation schemas
const createProviderSchema = z.object({
    name: z.string().min(1).max(100),
    providerType: z.nativeEnum(AIProvider),
    baseUrl: z.string().url(),
    apiKey: z.string().min(1)
});

const updateProviderSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    baseUrl: z.string().url().optional(),
    apiKey: z.string().min(1).optional(),
    isActive: z.boolean().optional()
});

const testProviderSchema = z.object({
    providerId: z.string().optional(),
    baseUrl: z.string().url().optional(),
    apiKey: z.string().min(1).optional()
}).refine(
    (data) => data.providerId || (data.baseUrl && data.apiKey),
    "Either providerId or both baseUrl and apiKey must be provided"
);

export class ModelProvidersController extends BaseController {
    static logger = createLogger('ModelProvidersController');

    /**
     * Get all custom providers for the authenticated user
     */
    static async getProviders(_request: Request, env: Env, _ctx: ExecutionContext, context: RouteContext): Promise<ControllerResponse<ApiResponse<ModelProvidersListData>>> {
        try {
            const user = context.user!;
            const modelProvidersService = new ModelProvidersService(env);
            const providers = await modelProvidersService.getUserProviders(user.id);
            
            return ModelProvidersController.createSuccessResponse({
                providers: providers.filter(p => p.isActive)
            });
        } catch (error) {
            this.logger.error('Error getting providers:', error);
            return ModelProvidersController.createErrorResponse<ModelProvidersListData>('Failed to get providers', 500);
        }
    }

    /**
     * Get a specific provider by ID
     */
    static async getProvider(request: Request, env: Env, _ctx: ExecutionContext, context: RouteContext): Promise<ControllerResponse<ApiResponse<ModelProviderData>>> {
        try {
            const user = context.user!;
    
            const url = new URL(request.url);
            const providerId = url.pathname.split('/').pop();
    
            if (!providerId) {
                return ModelProvidersController.createErrorResponse<ModelProviderData>('Provider ID is required', 400);
            }

            const modelProvidersService = new ModelProvidersService(env);
            const provider = await modelProvidersService.getProvider(user.id, providerId);
            
            if (!provider) {
                throw new Error('Provider not found');
            }

            return ModelProvidersController.createSuccessResponse({
                provider
            });
        } catch (error) {
            this.logger.error('Error getting provider:', error);
            return ModelProvidersController.createErrorResponse<ModelProviderData>('Failed to get provider', 500);
        }
    }

    /**
     * Create a new custom provider
     */
    static async createProvider(request: Request, env: Env, _ctx: ExecutionContext, context: RouteContext): Promise<ControllerResponse<ApiResponse<ModelProviderCreateData>>> {
        try {
            const user = context.user!;
    
            const bodyResult = await ModelProvidersController.parseJsonBody<CreateProviderRequest>(request);
            if (!bodyResult.success) {
                return bodyResult.response as ControllerResponse<ApiResponse<ModelProviderCreateData>>;
            }
    
            const validation = createProviderSchema.safeParse(bodyResult.data);
            if (!validation.success) {
                return ModelProvidersController.createErrorResponse<ModelProviderCreateData>(
                    `Validation error: ${validation.error.errors.map(e => e.message).join(', ')}`, 
                    400
                );
            }
    
            const { name, providerType, baseUrl, apiKey } = validation.data;
            const modelProvidersService = new ModelProvidersService(env);
            const exists = await modelProvidersService.providerExists(user.id, name);
            if (exists) {
                throw new Error('Provider name already exists');
            }
    
            // Fetch available models for the provider
            const modelRegistry = new ModelRegistry(env);
            let availableModels: string[] = [];
            try {
                const models = await modelRegistry.getModelsForProvider(providerType, apiKey, baseUrl);
                availableModels = models.map(m => m.id);
            } catch (error) {
                this.logger.warn('Failed to fetch models for provider:', error);
            }
    
            const secretsService = new SecretsService(env);
            const secretResult = await secretsService.storeSecret(user.id, {
                name: `${name} API Key`,
                provider: providerType,
                secretType: 'api_key',
                value: apiKey,
                description: `API key for ${providerType} provider: ${name}`,
                expiresAt: null
            });
    
            const provider = await modelProvidersService.createProvider(user.id, {
                name,
                providerType,
                baseUrl,
                secretId: secretResult.id,
                availableModels,
                modelsLastFetched: availableModels.length > 0 ? new Date() : undefined
            });
    
            return ModelProvidersController.createSuccessResponse<ModelProviderCreateData>({
                provider
            });
        } catch (error) {
            return ModelProvidersController.createErrorResponse<ModelProviderCreateData>(
                'Failed to create provider',
                500
            );
        }
    }

    /**
     * Update an existing provider
     */
    static async updateProvider(request: Request, env: Env, _ctx: ExecutionContext, context: RouteContext): Promise<ControllerResponse<ApiResponse<ModelProviderUpdateData>>> {
        try {
            const user = context.user!;
    
            const url = new URL(request.url);
            const providerId = url.pathname.split('/').pop();
    
            if (!providerId) {
                return ModelProvidersController.createErrorResponse<ModelProviderUpdateData>('Provider ID is required', 400);
            }
    
            const bodyResult = await ModelProvidersController.parseJsonBody<UpdateProviderRequest>(request);
            if (!bodyResult.success) {
                return bodyResult.response as ControllerResponse<ApiResponse<ModelProviderUpdateData>>;
            }
    
            const validation = updateProviderSchema.safeParse(bodyResult.data);
            if (!validation.success) {
                return ModelProvidersController.createErrorResponse<ModelProviderUpdateData>(
                    `Validation error: ${validation.error.errors.map(e => e.message).join(', ')}`, 
                    400
                );
            }
    
            const updates = validation.data;
            const modelProvidersService = new ModelProvidersService(env);
            const secretsService = new SecretsService(env);
            const existingProvider = await modelProvidersService.getProvider(user.id, providerId);
            if (!existingProvider) {
                throw new Error('Provider not found');
            }
    
            let secretId = existingProvider.secretId;
    
            if (updates.apiKey) {
                if (existingProvider.secretId) {
                    await secretsService.deleteSecret(user.id, existingProvider.secretId);
                }
                
                const secretResult = await secretsService.storeSecret(user.id, {
                    name: `${updates.name || existingProvider.name} API Key`,
                    provider: 'custom',
                    secretType: 'api_key',
                    value: updates.apiKey,
                    description: `API key for custom provider: ${updates.name || existingProvider.name}`,
                    expiresAt: null
                });
                secretId = secretResult.id;
            }
    
            const updatedProvider = await modelProvidersService.updateProvider(user.id, providerId, {
                name: updates.name,
                baseUrl: updates.baseUrl,
                isActive: updates.isActive,
                secretId
            });
    
            if (!updatedProvider) {
                throw new Error('Failed to update provider');
            }
    
            return ModelProvidersController.createSuccessResponse<ModelProviderUpdateData>({
                provider: updatedProvider
            });
        } catch (error) {
            this.logger.error('Error updating provider:', error);
            return ModelProvidersController.createErrorResponse<ModelProviderUpdateData>('Failed to update provider', 500);
        }
    }

    /**
     * Delete a provider
     */
    static async deleteProvider(request: Request, env: Env, _ctx: ExecutionContext, context: RouteContext): Promise<ControllerResponse<ApiResponse<ModelProviderDeleteData>>> {
        try {
            const user = context.user!;
    
            const url = new URL(request.url);
            const providerId = url.pathname.split('/').pop();
    
            if (!providerId) {
                return ModelProvidersController.createErrorResponse<ModelProviderDeleteData>('Provider ID is required', 400);
            }
            
            const modelProvidersService = new ModelProvidersService(env);
            const secretsService = new SecretsService(env);
            const existingProvider = await modelProvidersService.getProvider(user.id, providerId);
            if (!existingProvider) {
                throw new Error('Provider not found');
            }
    
            if (existingProvider.secretId) {
                await secretsService.deleteSecret(user.id, existingProvider.secretId);
            }
    
            const updated = await modelProvidersService.updateProvider(user.id, providerId, {
                isActive: false
            });
    
            return ModelProvidersController.createSuccessResponse<ModelProviderDeleteData>({
                success: !!updated,
                providerId
            });
        } catch (error) {
            this.logger.error('Error deleting provider:', error);
            return ModelProvidersController.createErrorResponse<ModelProviderDeleteData>('Failed to delete provider', 500);
        }
    }

    /**
     * Test provider connection
     */
    static async testProvider(request: Request, env: Env, _ctx: ExecutionContext, context: RouteContext): Promise<ControllerResponse<ApiResponse<ModelProviderTestData>>> {
        try {
            const user = context.user!;
    
            const bodyResult = await ModelProvidersController.parseJsonBody<TestProviderRequest>(request);
            if (!bodyResult.success) {
                return bodyResult.response as ControllerResponse<ApiResponse<ModelProviderTestData>>;
            }
    
            const validation = testProviderSchema.safeParse(bodyResult.data);
            if (!validation.success) {
                return ModelProvidersController.createErrorResponse<ModelProviderTestData>(
                    `Validation error: ${validation.error.errors.map(e => e.message).join(', ')}`, 
                    400
                );
            }
            
            let baseUrl: string;
            let apiKey: string;
    
            if (validation.data.providerId) {
                const modelProvidersService = new ModelProvidersService(env);
                const secretsService = new SecretsService(env);
                const provider = await modelProvidersService.getProvider(user.id, validation.data.providerId);
                if (!provider) {
                    throw new Error('Provider not found');
                }
    
                if (!provider.secretId) {
                    throw new Error('Provider has no API key');
                }
    
                const secretValue = await secretsService.getSecretValue(user.id, provider.secretId);
                if (!secretValue) {
                    throw new Error('API key not found');
                }
    
                baseUrl = provider.baseUrl;
                apiKey = secretValue;
            } else {
                baseUrl = validation.data.baseUrl!;
                apiKey = validation.data.apiKey!;
            }
    
            const startTime = Date.now();
            try {
                // Determine provider type from the provider ID or base URL
                let providerType = AIProvider.CUSTOM;
                if (validation.data.providerId) {
                    const provider = await modelProvidersService.getProvider(user.id, validation.data.providerId);
                    if (provider?.providerType) {
                        providerType = provider.providerType as AIProvider;
                    }
                } else {
                    // Try to detect provider type from base URL
                    const urlLower = baseUrl.toLowerCase();
                    if (urlLower.includes('openai.com')) {
                        providerType = AIProvider.OPENAI;
                    } else if (urlLower.includes('anthropic.com')) {
                        providerType = AIProvider.ANTHROPIC;
                    } else if (urlLower.includes('openrouter.ai')) {
                        providerType = AIProvider.OPENROUTER;
                    } else if (urlLower.includes('groq.com')) {
                        providerType = AIProvider.GROQ;
                    } else if (urlLower.includes('cerebras.ai')) {
                        providerType = AIProvider.CEREBRAS;
                    } else if (urlLower.includes('together.xyz')) {
                        providerType = AIProvider.TOGETHER;
                    } else if (urlLower.includes('anyscale.com')) {
                        providerType = AIProvider.ANYSCALE;
                    } else if (urlLower.includes('perplexity.ai')) {
                        providerType = AIProvider.PERPLEXITY;
                    } else if (urlLower.includes('fireworks.ai')) {
                        providerType = AIProvider.FIREWORKS;
                    } else if (urlLower.includes('deepinfra.com')) {
                        providerType = AIProvider.DEEPINFRA;
                    } else if (urlLower.includes('generativelanguage.googleapis.com')) {
                        providerType = AIProvider.GOOGLE_AI_STUDIO;
                    }
                }
                
                // Fetch available models
                const modelRegistry = new ModelRegistry(env);
                const models = await modelRegistry.getModelsForProvider(providerType, apiKey, baseUrl);
                const responseTime = Date.now() - startTime;
    
                if (models.length > 0) {
                    return ModelProvidersController.createSuccessResponse<ModelProviderTestData>({
                        success: true,
                        responseTime,
                        availableModels: models.map(m => m.id)
                    });
                } else {
                    // If no models found, still try basic connectivity test
                    const testUrl = `${baseUrl.replace(/\/$/, '')}/models`;
                    const response = await fetch(testUrl, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                            'Content-Type': 'application/json'
                        }
                    });
                    
                    if (response.ok) {
                        return ModelProvidersController.createSuccessResponse<ModelProviderTestData>({
                            success: true,
                            responseTime,
                            availableModels: []
                        });
                    } else {
                        const errorText = await response.text();
                        return ModelProvidersController.createErrorResponse<ModelProviderTestData>(
                            `API request failed: ${response.status} ${errorText}`,
                            500
                        );
                    }
                }
            } catch (error) {
                return ModelProvidersController.createErrorResponse<ModelProviderTestData>(
                    `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                    500
                );
            }
        } catch (error) {
            this.logger.error('Error testing provider:', error);
            return ModelProvidersController.createErrorResponse<ModelProviderTestData>('Failed to test provider', 500);
        }
    }
}