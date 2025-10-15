import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Eye, EyeOff, Loader2, CheckCircle, XCircle, Server, Key, Globe, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import type { UserModelProvider, ModelProviderTestData } from '@/api-types';

// Provider logos
import OpenAILogo from '@/assets/provider-logos/openai.svg?react';
import AnthropicLogo from '@/assets/provider-logos/anthropic.svg?react';

interface CustomProviderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onProviderAdded: () => void;
    existingProvider?: UserModelProvider;
}

const PROVIDER_TYPES = [
    {
        id: 'openai',
        name: 'OpenAI',
        displayName: 'OpenAI',
        description: 'Official OpenAI API',
        defaultBaseUrl: 'https://api.openai.com/v1',
        icon: OpenAILogo,
        supportsModels: true,
    },
    {
        id: 'anthropic',
        name: 'Anthropic',
        displayName: 'Anthropic',
        description: 'Official Anthropic API',
        defaultBaseUrl: 'https://api.anthropic.com/v1',
        icon: AnthropicLogo,
        supportsModels: false,
    },
    {
        id: 'openai-compatible',
        name: 'OpenAI Compatible',
        displayName: 'OpenAI Compatible',
        description: 'Any OpenAI-compatible API (Ollama, vLLM, etc.)',
        defaultBaseUrl: '',
        icon: Server,
        requiresBaseUrl: true,
        supportsModels: true,
    },
    {
        id: 'anthropic-compatible',
        name: 'Anthropic Compatible',
        displayName: 'Anthropic Compatible',
        description: 'Any Anthropic-compatible API',
        defaultBaseUrl: '',
        icon: Server,
        requiresBaseUrl: true,
        supportsModels: false,
    },
    {
        id: 'openrouter',
        name: 'OpenRouter',
        displayName: 'OpenRouter',
        description: 'Access 100+ models through one API',
        defaultBaseUrl: 'https://openrouter.ai/api/v1',
        icon: Globe,
        supportsModels: true,
    },
    {
        id: 'groq',
        name: 'Groq',
        displayName: 'Groq',
        description: 'Ultra-fast inference for Llama & Mixtral',
        defaultBaseUrl: 'https://api.groq.com/openai/v1',
        icon: Server,
        supportsModels: true,
    },
    {
        id: 'together',
        name: 'Together AI',
        displayName: 'Together AI',
        description: 'Large open-source models',
        defaultBaseUrl: 'https://api.together.xyz/v1',
        icon: Server,
        supportsModels: true,
    },
    {
        id: 'anyscale',
        name: 'Anyscale',
        displayName: 'Anyscale',
        description: 'Scalable open-source models',
        defaultBaseUrl: 'https://api.endpoints.anyscale.com/v1',
        icon: Server,
        supportsModels: true,
    },
    {
        id: 'custom',
        name: 'Custom Provider',
        displayName: 'Custom Provider',
        description: 'Any other API endpoint',
        defaultBaseUrl: '',
        icon: Server,
        requiresBaseUrl: true,
        supportsModels: true,
    },
];

export function CustomProviderModal({
    isOpen,
    onClose,
    onProviderAdded,
    existingProvider,
}: CustomProviderModalProps) {
    const [providerType, setProviderType] = useState('openai-compatible');
    const [name, setName] = useState('');
    const [baseUrl, setBaseUrl] = useState('');
    const [apiKey, setApiKey] = useState('');
    const [showApiKey, setShowApiKey] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [testResult, setTestResult] = useState<{
        success: boolean;
        message: string;
        models?: string[];
    } | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('standard');

    useEffect(() => {
        if (existingProvider) {
            setProviderType(existingProvider.providerType || 'custom');
            setName(existingProvider.name);
            setBaseUrl(existingProvider.baseUrl);
            // API key is not returned for security reasons
        } else {
            // Reset form when opening for new provider
            resetForm();
        }
    }, [existingProvider, isOpen]);

    useEffect(() => {
        // Update base URL when provider type changes
        const provider = PROVIDER_TYPES.find(p => p.id === providerType);
        if (provider && provider.defaultBaseUrl && !existingProvider) {
            setBaseUrl(provider.defaultBaseUrl);
        }
    }, [providerType, existingProvider]);

    const resetForm = () => {
        setProviderType('openai-compatible');
        setName('');
        setBaseUrl('');
        setApiKey('');
        setShowApiKey(false);
        setTestResult(null);
        setActiveTab('standard');
    };

    const handleTest = async () => {
        if (!baseUrl || !apiKey) {
            toast.error('Please provide both base URL and API key');
            return;
        }

        setIsTesting(true);
        setTestResult(null);

        try {
            const response = await apiClient.testModelProvider({
                baseUrl,
                apiKey,
            });

            if (response.success && response.data) {
                const { success, error, availableModels } = response.data;
                
                if (success) {
                    setTestResult({
                        success: true,
                        message: 'Connection successful!',
                        models: availableModels,
                    });
                    toast.success('Provider connection test successful');
                } else {
                    setTestResult({
                        success: false,
                        message: error || 'Connection failed',
                    });
                    toast.error(error || 'Provider connection test failed');
                }
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Test failed';
            setTestResult({
                success: false,
                message,
            });
            toast.error(message);
        } finally {
            setIsTesting(false);
        }
    };

    const handleSave = async () => {
        if (!name || !baseUrl || (!existingProvider && !apiKey)) {
            toast.error('Please fill in all required fields');
            return;
        }

        setIsSaving(true);

        try {
            if (existingProvider) {
                // Update existing provider
                const updateData: any = { name, baseUrl, providerType };
                if (apiKey) {
                    updateData.apiKey = apiKey;
                }
                
                const response = await apiClient.updateModelProvider(
                    existingProvider.id,
                    updateData
                );
                
                if (response.success) {
                    toast.success('Provider updated successfully');
                    onProviderAdded();
                    onClose();
                }
            } else {
                // Create new provider
                const response = await apiClient.createModelProvider({
                    name,
                    providerType,
                    baseUrl,
                    apiKey,
                });
                
                if (response.success) {
                    toast.success('Provider added successfully');
                    onProviderAdded();
                    onClose();
                }
            }
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : 'Failed to save provider'
            );
        } finally {
            setIsSaving(false);
        }
    };

    const selectedProvider = PROVIDER_TYPES.find(p => p.id === providerType);
    const requiresBaseUrl = selectedProvider?.requiresBaseUrl || !selectedProvider?.defaultBaseUrl;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {existingProvider ? 'Edit' : 'Add'} Custom AI Provider
                    </DialogTitle>
                    <DialogDescription>
                        Configure a custom AI provider with your own API endpoint and key
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    <Tabs value={activeTab} onValueChange={setActiveTab}>
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="standard">Standard Providers</TabsTrigger>
                            <TabsTrigger value="compatible">Compatible APIs</TabsTrigger>
                        </TabsList>

                        <TabsContent value="standard" className="space-y-4">
                            <div className="space-y-2">
                                <Label>Provider Type</Label>
                                <RadioGroup
                                    value={providerType}
                                    onValueChange={setProviderType}
                                >
                                    {PROVIDER_TYPES.filter(p => !p.id.includes('compatible') && p.id !== 'custom').map((provider) => {
                                        const Icon = provider.icon;
                                        return (
                                            <div key={provider.id} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-bg-3/50 cursor-pointer">
                                                <RadioGroupItem value={provider.id} id={provider.id} />
                                                <Label
                                                    htmlFor={provider.id}
                                                    className="flex items-center gap-3 cursor-pointer flex-1"
                                                >
                                                    {typeof Icon === 'function' ? (
                                                        <Icon className="h-5 w-5" />
                                                    ) : (
                                                        <Icon className="h-5 w-5 text-text-tertiary" />
                                                    )}
                                                    <div>
                                                        <div className="font-medium">{provider.displayName}</div>
                                                        <div className="text-sm text-text-tertiary">
                                                            {provider.description}
                                                        </div>
                                                    </div>
                                                </Label>
                                            </div>
                                        );
                                    })}
                                </RadioGroup>
                            </div>
                        </TabsContent>

                        <TabsContent value="compatible" className="space-y-4">
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                    Compatible APIs allow you to connect to any service that implements the OpenAI or Anthropic API format, such as Ollama, vLLM, or custom deployments.
                                </AlertDescription>
                            </Alert>

                            <div className="space-y-2">
                                <Label>API Compatibility</Label>
                                <RadioGroup
                                    value={providerType}
                                    onValueChange={setProviderType}
                                >
                                    {PROVIDER_TYPES.filter(p => p.id.includes('compatible') || p.id === 'custom').map((provider) => {
                                        const Icon = provider.icon;
                                        return (
                                            <div key={provider.id} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-bg-3/50 cursor-pointer">
                                                <RadioGroupItem value={provider.id} id={provider.id} />
                                                <Label
                                                    htmlFor={provider.id}
                                                    className="flex items-center gap-3 cursor-pointer flex-1"
                                                >
                                                    <Icon className="h-5 w-5 text-text-tertiary" />
                                                    <div>
                                                        <div className="font-medium">{provider.displayName}</div>
                                                        <div className="text-sm text-text-tertiary">
                                                            {provider.description}
                                                        </div>
                                                    </div>
                                                </Label>
                                            </div>
                                        );
                                    })}
                                </RadioGroup>
                            </div>
                        </TabsContent>
                    </Tabs>

                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="name">Display Name</Label>
                            <Input
                                id="name"
                                placeholder="e.g., My Local Ollama"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                            <p className="text-xs text-text-tertiary mt-1">
                                A friendly name to identify this provider
                            </p>
                        </div>

                        <div>
                            <Label htmlFor="baseUrl">Base URL</Label>
                            <Input
                                id="baseUrl"
                                placeholder={
                                    requiresBaseUrl
                                        ? "e.g., http://localhost:11434/v1"
                                        : selectedProvider?.defaultBaseUrl
                                }
                                value={baseUrl}
                                onChange={(e) => setBaseUrl(e.target.value)}
                                disabled={!requiresBaseUrl && !!selectedProvider?.defaultBaseUrl}
                            />
                            <p className="text-xs text-text-tertiary mt-1">
                                {requiresBaseUrl
                                    ? "The base URL of your API endpoint"
                                    : "Using the official API endpoint"}
                            </p>
                        </div>

                        <div>
                            <Label htmlFor="apiKey">API Key</Label>
                            <div className="relative">
                                <Input
                                    id="apiKey"
                                    type={showApiKey ? 'text' : 'password'}
                                    placeholder={existingProvider ? "Leave blank to keep existing key" : "Your API key"}
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    className="pr-10"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                                    onClick={() => setShowApiKey(!showApiKey)}
                                >
                                    {showApiKey ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                            <p className="text-xs text-text-tertiary mt-1">
                                {existingProvider
                                    ? "Leave blank to keep the existing API key"
                                    : "Your API key for authentication"}
                            </p>
                        </div>

                        {testResult && (
                            <Alert variant={testResult.success ? "default" : "destructive"}>
                                <div className="flex items-start gap-2">
                                    {testResult.success ? (
                                        <CheckCircle className="h-4 w-4 mt-0.5" />
                                    ) : (
                                        <XCircle className="h-4 w-4 mt-0.5" />
                                    )}
                                    <div className="flex-1">
                                        <AlertDescription>{testResult.message}</AlertDescription>
                                        {testResult.models && testResult.models.length > 0 && (
                                            <div className="mt-2">
                                                <p className="text-sm font-medium mb-1">
                                                    Available models ({testResult.models.length}):
                                                </p>
                                                <div className="flex flex-wrap gap-1">
                                                    {testResult.models.slice(0, 10).map((model) => (
                                                        <Badge key={model} variant="secondary" className="text-xs">
                                                            {model}
                                                        </Badge>
                                                    ))}
                                                    {testResult.models.length > 10 && (
                                                        <Badge variant="outline" className="text-xs">
                                                            +{testResult.models.length - 10} more
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Alert>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handleTest}
                        disabled={!baseUrl || !apiKey || isTesting}
                    >
                        {isTesting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Testing...
                            </>
                        ) : (
                            'Test Connection'
                        )}
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={
                            !name ||
                            !baseUrl ||
                            (!existingProvider && !apiKey) ||
                            isSaving
                        }
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            existingProvider ? 'Update Provider' : 'Add Provider'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}