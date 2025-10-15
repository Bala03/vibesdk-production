-- Add provider type and available models to user_model_providers table
ALTER TABLE user_model_providers ADD COLUMN provider_type TEXT NOT NULL DEFAULT 'custom';
ALTER TABLE user_model_providers ADD COLUMN available_models TEXT;
ALTER TABLE user_model_providers ADD COLUMN models_last_fetched INTEGER;