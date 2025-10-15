import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Plus, Server, Trash2, Edit, RefreshCw, CheckCircle, XCircle, Globe, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { CustomProviderModal } from './custom-provider-modal';
import type { UserModelProvider, AvailableModelsData } from '@/api-types';

// Provider logos
import OpenAILogo from '@/assets/provider-logos/openai.svg?react';
import AnthropicLogo from '@/assets/provider-logos/anthropic.svg?react';
import GoogleLogo from '@/assets/provider-logos/google.svg?react';

interface CustomProvidersSectionProps {
    onProvidersChanged?: () => void;
}

const PROVIDER_LOGOS: Record<string, React.ComponentType<{ className?: string }>> = {
    openai: OpenAILogo,
    anthropic: AnthropicLogo,
    'google-ai-studio': GoogleLogo,
    google: GoogleLogo,
};

export function CustomProvidersSection({ onProvidersChanged }: CustomProvidersSectionProps) {
    const [providers, setProviders] = useState<UserModelProvider[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProvider, setEditingProvider] = useState<UserModelProvider | undefined>();
    const [refreshingModels, setRefreshingModels] = useState<string | null>(null);
    const [availableModels, setAvailableModels] = useState<AvailableModelsData | null>(null);

    useEffect(() => {
        loadProviders();
        loadAvailableModels();
    }, []);

    const loadProviders = async () => {
        try {
            setLoading(true);
            const response = await apiClient.getModelProviders();
            if (response.success && response.data) {
                setProviders(response.data.providers);
            }
        } catch (error) {
            console.error('Error loading providers:', error);
            toast.error('Failed to load custom providers');
        } finally {
            setLoading(false);
        }
    };

    const loadAvailableModels = async () => {
        try {
            const response = await apiClient.getAvailableModels();
            if (response.success && response.data) {
                setAvailableModels(response.data);
            }
        } catch (error) {
            console.error('Error loading available models:', error);
        }
    };

    const handleDeleteProvider = async (providerId: string) => {
        try {
            const response = await apiClient.deleteModelProvider(providerId);
            if (response.success) {
                toast.success('Provider removed successfully');
                loadProviders();
                loadAvailableModels();
                onProvidersChanged?.();
            }
        } catch (error) {
            console.error('Error deleting provider:', error);
            toast.error('Failed to delete provider');
        }
    };

    const handleRefreshModels = async (provider: UserModelProvider) => {
        try {
            setRefreshingModels(provider.id);
            const response = await apiClient.refreshProviderModels(provider.providerType || provider.name);
            if (response.success) {
                toast.success(`Models refreshed for ${provider.name}`);
                loadProviders();
                loadAvailableModels();
            }
        } catch (error) {
            console.error('Error refreshing models:', error);
            toast.error('Failed to refresh models');
        } finally {
            setRefreshingModels(null);
        }
    };

    const handleProviderAdded = () => {
        loadProviders();
        loadAvailableModels();
        onProvidersChanged?.();
        setEditingProvider(undefined);
    };

    const getProviderLogo = (providerType: string, className: string = 'h-5 w-5') => {
        const LogoComponent = PROVIDER_LOGOS[providerType];
        if (LogoComponent) {
            return <LogoComponent className={className} />;
        }

        // Default icons for different provider types
        if (providerType.includes('compatible') || providerType === 'custom') {
            return <Server className={className + ' text-text-tertiary'} />;
        }
        
        return <Globe className={className + ' text-text-tertiary'} />;
    };

    const getModelCount = (providerType: string): number => {
        if (!availableModels) return 0;
        const provider = availableModels.providers.find(p => p.provider === providerType);
        return provider?.models.length || 0;
    };

    return (
        <>
            <Card id="custom-providers">
                <CardHeader variant="minimal">
                    <div className="flex items-center justify-between border-b w-full py-3">
                        <div className="flex items-center gap-3 text-text-primary">
                            <Server className="h-5 w-5" />
                            <div>
                                <CardTitle>Custom AI Providers</CardTitle>
                            </div>
                        </div>
                        <Button
                            size="sm"
                            onClick={() => {
                                setEditingProvider(undefined);
                                setModalOpen(true);
                            }}
                            className="gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Add Provider
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4 px-6 mt-6">
                    <p className="text-sm text-text-tertiary">
                        Connect to any OpenAI or Anthropic-compatible API endpoint, including local models like Ollama, or cloud services like OpenRouter.
                    </p>

                    {loading ? (
                        <div className="flex items-center gap-3 py-8 justify-center">
                            <Loader2 className="h-5 w-5 animate-spin text-text-tertiary" />
                            <span className="text-sm text-text-tertiary">Loading providers...</span>
                        </div>
                    ) : providers.length === 0 ? (
                        <div className="text-center py-8 border-2 border-dashed dark:border-bg-4 rounded-lg">
                            <Server className="h-8 w-8 text-text-tertiary mx-auto mb-2" />
                            <p className="text-sm text-text-tertiary mb-4">
                                No custom providers configured yet
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setEditingProvider(undefined);
                                    setModalOpen(true);
                                }}
                                className="gap-2"
                            >
                                <Plus className="h-4 w-4" />
                                Add Your First Provider
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {providers.map((provider) => {
                                const modelCount = getModelCount(provider.providerType || provider.name);
                                const isRefreshing = refreshingModels === provider.id;
                                
                                return (
                                    <div
                                        key={provider.id}
                                        className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${
                                            provider.isActive
                                                ? 'bg-bg-4'
                                                : 'bg-bg-3/20 border-dashed opacity-70'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={`flex items-center justify-center w-10 h-10 rounded-md border shadow-sm ${
                                                    provider.isActive
                                                        ? 'bg-white'
                                                        : 'bg-bg-3 border-dashed opacity-60'
                                                }`}
                                            >
                                                {getProviderLogo(
                                                    provider.providerType || 'custom',
                                                    `h-6 w-6 ${provider.isActive ? '' : 'opacity-60'}`
                                                )}
                                            </div>
                                            <div>
                                                <p className={`font-medium ${provider.isActive ? '' : 'opacity-60'}`}>
                                                    {provider.name}
                                                </p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Badge
                                                        variant={provider.isActive ? 'default' : 'outline'}
                                                        className={`text-xs ${provider.isActive ? '' : 'opacity-60'}`}
                                                    >
                                                        {provider.isActive ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-xs ${provider.isActive ? '' : 'opacity-60'}`}
                                                    >
                                                        {provider.providerType || 'custom'}
                                                    </Badge>
                                                    {modelCount > 0 && (
                                                        <Badge
                                                            variant="secondary"
                                                            className={`text-xs ${provider.isActive ? '' : 'opacity-60'}`}
                                                        >
                                                            {modelCount} models
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-xs text-text-tertiary mt-1">
                                                    {provider.baseUrl}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleRefreshModels(provider)}
                                                disabled={isRefreshing}
                                                title="Refresh available models"
                                            >
                                                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    setEditingProvider(provider);
                                                    setModalOpen(true);
                                                }}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-destructive hover:text-destructive"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Remove Provider</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Are you sure you want to remove "{provider.name}"? This will delete the API key and you'll need to add it again to use this provider.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            onClick={() => handleDeleteProvider(provider.id)}
                                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                        >
                                                            Remove Provider
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {providers.length > 0 && availableModels && (
                        <div className="mt-6 p-4 bg-bg-3/50 rounded-lg">
                            <h4 className="text-sm font-medium mb-2">Provider Summary</h4>
                            <div className="space-y-1 text-xs text-text-tertiary">
                                <p>• {providers.filter(p => p.isActive).length} active providers configured</p>
                                <p>• {availableModels.totalModels} total models available</p>
                                <p>• Custom providers enable you to use your own API keys and bypass rate limits</p>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <CustomProviderModal
                isOpen={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setEditingProvider(undefined);
                }}
                onProviderAdded={handleProviderAdded}
                existingProvider={editingProvider}
            />
        </>
    );
}