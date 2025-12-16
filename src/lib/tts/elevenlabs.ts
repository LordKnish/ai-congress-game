
export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string;
  labels?: Record<string, string>;
}

export interface ElevenLabsResponse {
  voices: ElevenLabsVoice[];
}

const BASE_URL = "https://api.elevenlabs.io/v1";

export async function generateSpeech(
  text: string,
  voiceId: string,
  apiKey: string,
  stability: number = 0.5,
  similarityBoost: number = 0.75
): Promise<ArrayBuffer> {
  if (!apiKey) {
    throw new Error("ElevenLabs API key is missing");
  }

  const response = await fetch(`${BASE_URL}/text-to-speech/${voiceId}`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: {
        stability,
        similarity_boost: similarityBoost,
      },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      `ElevenLabs API error: ${response.status} ${response.statusText} - ${JSON.stringify(errorData)}`
    );
  }

  return await response.arrayBuffer();
}

export async function getVoices(apiKey: string): Promise<ElevenLabsVoice[]> {
  if (!apiKey) {
    throw new Error("ElevenLabs API key is missing");
  }

  const response = await fetch(`${BASE_URL}/voices`, {
    method: "GET",
    headers: {
      "xi-api-key": apiKey,
    },
  });

  if (!response.ok) {
    throw new Error(`ElevenLabs API error: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as ElevenLabsResponse;
  return data.voices;
}
