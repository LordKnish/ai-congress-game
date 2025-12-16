
export interface WebSpeechOptions {
  voice?: SpeechSynthesisVoice;
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

export function isWebSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getWebVoices(): SpeechSynthesisVoice[] {
  if (!isWebSpeechSupported()) {
    return [];
  }
  return window.speechSynthesis.getVoices();
}

// Returns a promise that resolves when voices are loaded
export function waitForVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (!isWebSpeechSupported()) {
      resolve([]);
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }

    // Voices not loaded yet, wait for them
    const handleVoicesChanged = () => {
      const loadedVoices = window.speechSynthesis.getVoices();
      window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      resolve(loadedVoices);
    };

    window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);

    // Timeout fallback in case voiceschanged never fires
    setTimeout(() => {
      window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      resolve(window.speechSynthesis.getVoices());
    }, 1000);
  });
}

export function speakWeb(text: string, options: WebSpeechOptions = {}): SpeechSynthesisUtterance | null {
  if (!isWebSpeechSupported()) {
    options.onError?.('Web Speech API not supported');
    return null;
  }

  // Cancel any ongoing speech first to avoid queuing issues
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  // Set voice - if not provided, let browser use default
  if (options.voice) {
    utterance.voice = options.voice;
  }
  
  // Rate should be between 0.1 and 10, default is 1
  if (options.rate !== undefined) {
    utterance.rate = Math.max(0.1, Math.min(10, options.rate));
  }
  
  // Pitch should be between 0 and 2, default is 1
  if (options.pitch !== undefined) {
    utterance.pitch = Math.max(0, Math.min(2, options.pitch));
  }

  // Volume should be between 0 and 1
  if (options.volume !== undefined) {
    utterance.volume = Math.max(0, Math.min(1, options.volume));
  }

  if (options.onStart) {
    utterance.onstart = options.onStart;
  }

  if (options.onEnd) {
    utterance.onend = options.onEnd;
  }

  utterance.onerror = (event) => {
    // 'canceled' is not really an error, it happens when we call cancel()
    if (event.error === 'canceled') {
      return;
    }
    const errorMessage = event.error || 'Unknown speech synthesis error';
    console.warn('Web Speech Error:', errorMessage);
    options.onError?.(errorMessage);
  };

  // Small delay to ensure cancel() has completed
  setTimeout(() => {
    window.speechSynthesis.speak(utterance);
  }, 50);

  return utterance;
}

export function cancelWebSpeech() {
  if (!isWebSpeechSupported()) {
    return;
  }
  window.speechSynthesis.cancel();
}
