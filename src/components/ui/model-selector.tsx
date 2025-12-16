"use client";

import * as React from "react";
import { Combobox } from "./combobox";
import { HUMAN_PLAYER_MODEL_ID } from "@/types/settings";

interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  pricing?: {
    prompt: string;
    completion: string;
  };
  context_length?: number;
}

interface ModelSelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  apiKey?: string;
  disabled?: boolean;
  className?: string;
}

export function ModelSelector({
  value,
  onValueChange,
  apiKey,
  disabled = false,
  className,
}: ModelSelectorProps) {
  const [models, setModels] = React.useState<OpenRouterModel[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [hasFetched, setHasFetched] = React.useState(false);

  // Fetch models from OpenRouter API
  const fetchModels = React.useCallback(async () => {
    if (!apiKey || hasFetched) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Use the OpenRouter models endpoint directly
      const response = await fetch("https://openrouter.ai/api/v1/models", {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "http://localhost:3000",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch models: ${response.status}`);
      }

      const data = await response.json();
      
      // The API returns { data: Model[] }
      if (data.data && Array.isArray(data.data)) {
        // Sort models by name for easier selection
        const sortedModels = data.data.sort((a: OpenRouterModel, b: OpenRouterModel) =>
          (a.name || a.id).localeCompare(b.name || b.id)
        );
        setModels(sortedModels);
        setHasFetched(true);
      }
    } catch (err) {
      console.error("Failed to fetch models:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch models");
    } finally {
      setLoading(false);
    }
  }, [apiKey, hasFetched]);

  // Fetch models when API key is available
  React.useEffect(() => {
    if (apiKey && !hasFetched) {
      fetchModels();
    }
  }, [apiKey, hasFetched, fetchModels]);

  // Build options list - ONLY from fetched models (no presets)
  const options = React.useMemo(() => {
    const modelOptions = models.map((model) => ({
      value: model.id,
      label: model.name || model.id,
      description: model.context_length
        ? `${(model.context_length / 1000).toFixed(0)}k context • ${model.id}`
        : model.id,
    }));

    // Add Human Player option at the top
    return [
      {
        value: HUMAN_PLAYER_MODEL_ID,
        label: "👤 Human Player",
        description: "You play as this representative",
      },
      ...modelOptions,
    ];
  }, [models]);

  // Check if selection is valid
  const isValidSelection = React.useMemo(() => {
    if (!value) return false;
    return options.some((o) => o.value === value);
  }, [options, value]);

  // Allow selecting Human Player even without API key
  const isHumanSelected = value === HUMAN_PLAYER_MODEL_ID;
  const isDisabled = disabled || (!apiKey && !isHumanSelected && !value);

  return (
    <div className={className}>
      <Combobox
        options={options}
        value={value}
        onValueChange={onValueChange}
        placeholder="Select a model..."
        searchPlaceholder="Search models..."
        emptyText={error || (apiKey ? "Loading models..." : "Enter API key first")}
        loading={loading}
        disabled={disabled}
      />
      {error && (
        <p className="mt-1 text-xs text-red-400">{error}</p>
      )}
      {!apiKey && !disabled && !isHumanSelected && (
        <p className="mt-1 text-xs text-amber-400">
          ⚠️ Enter API key to load AI models (or select Human Player)
        </p>
      )}
      {apiKey && !value && !loading && models.length > 0 && (
        <p className="mt-1 text-xs text-amber-400">
          ⚠️ Please select a model
        </p>
      )}
      {value && !isValidSelection && models.length > 0 && (
        <p className="mt-1 text-xs text-amber-400">
          ⚠️ Selected model not found - please reselect
        </p>
      )}
    </div>
  );
}
