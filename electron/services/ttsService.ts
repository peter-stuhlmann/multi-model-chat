import type { KeyVault } from '../keyVault';

// Voice mapping: provider + gender → voice identifier
const VOICE_MAP: Record<string, Record<string, string>> = {
  openai: { male: 'echo', female: 'nova' },
  elevenlabs: { male: 'onwK4e9ZLuTAKqWW03F9', female: '21m00Tcm4TlvDq8ikWAM' },
  groq: { male: 'leo', female: 'tara' },
  google: { male: 'Charon', female: 'Kore' },
};

let activeController: AbortController | null = null;

export async function ttsSpeak(
  text: string,
  provider: string,
  gender: string,
  keyVault: KeyVault
): Promise<{ audio: string }> {
  // Cancel any in-flight request
  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();
  const signal = activeController.signal;

  try {
    let result: { audio: string };

    switch (provider) {
      case 'openai':
      case 'groq':
        result = await openaiCompatibleTts(text, provider, gender, keyVault, signal);
        break;
      case 'elevenlabs':
        result = await elevenLabsTts(text, gender, keyVault, signal);
        break;
      case 'google':
        result = await googleTts(text, gender, keyVault, signal);
        break;
      default:
        throw new Error(`Unknown TTS provider: ${provider}`);
    }

    activeController = null;
    return result;
  } catch (err) {
    activeController = null;
    throw err;
  }
}

export function ttsStop(): void {
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
}

// --- OpenAI-compatible (OpenAI + Groq) ---

const OPENAI_COMPATIBLE_CONFIG: Record<string, { baseUrl: string; model: string; format: string }> = {
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'tts-1', format: 'mp3' },
  groq: { baseUrl: 'https://api.groq.com/openai/v1', model: 'playai/PlayDialog', format: 'wav' },
};

async function openaiCompatibleTts(
  text: string,
  provider: string,
  gender: string,
  keyVault: KeyVault,
  signal: AbortSignal
): Promise<{ audio: string }> {
  const apiKey = keyVault.getKey(provider);
  if (!apiKey) throw new Error(`${provider} API key not configured`);

  const config = OPENAI_COMPATIBLE_CONFIG[provider];
  const voice = VOICE_MAP[provider]?.[gender];
  if (!voice) throw new Error(`No ${gender} voice for ${provider}`);

  const response = await fetch(`${config.baseUrl}/audio/speech`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      input: text,
      voice,
      response_format: config.format,
    }),
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`${provider} TTS error ${response.status}: ${errorText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  const mime = config.format === 'wav' ? 'audio/wav' : 'audio/mpeg';
  return { audio: `data:${mime};base64,${base64}` };
}

// --- ElevenLabs ---

async function elevenLabsTts(
  text: string,
  gender: string,
  keyVault: KeyVault,
  signal: AbortSignal
): Promise<{ audio: string }> {
  const apiKey = keyVault.getKey('elevenlabs');
  if (!apiKey) throw new Error('ElevenLabs API key not configured');

  const voiceId = VOICE_MAP.elevenlabs?.[gender];
  if (!voiceId) throw new Error(`No ${gender} voice for ElevenLabs`);

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2',
      }),
      signal,
    }
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`ElevenLabs TTS error ${response.status}: ${errorText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  return { audio: `data:audio/mpeg;base64,${base64}` };
}

// --- Google Gemini ---

async function googleTts(
  text: string,
  gender: string,
  keyVault: KeyVault,
  signal: AbortSignal
): Promise<{ audio: string }> {
  const apiKey = keyVault.getKey('google');
  if (!apiKey) throw new Error('Google API key not configured');

  const voiceName = VOICE_MAP.google?.[gender];
  if (!voiceName) throw new Error(`No ${gender} voice for Google`);

  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
      signal,
    }
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Google TTS error ${response.status}: ${errorText}`);
  }

  const json = await response.json();
  // Gemini returns inline_data with base64 audio in PCM format
  const inlineData = json.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inlineData?.data) {
    throw new Error('Google TTS returned no audio data');
  }

  // Gemini returns audio/L16;rate=24000 PCM — wrap in WAV header
  const pcmBuffer = Buffer.from(inlineData.data, 'base64');
  const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
  const wavBase64 = wavBuffer.toString('base64');
  return { audio: `data:audio/wav;base64,${wavBase64}` };
}

// --- Audio format helper ---

export function ttsAudioFormat(provider: string): { ext: string; mime: string; filterName: string } {
  switch (provider) {
    case 'openai':
    case 'elevenlabs':
      return { ext: 'mp3', mime: 'audio/mpeg', filterName: 'MP3 Audio' };
    case 'groq':
    case 'google':
      return { ext: 'wav', mime: 'audio/wav', filterName: 'WAV Audio' };
    default:
      return { ext: 'mp3', mime: 'audio/mpeg', filterName: 'MP3 Audio' };
  }
}

// --- PCM to WAV conversion helper ---

function pcmToWav(pcm: Buffer, sampleRate: number, channels: number, bitsPerSample: number): Buffer {
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}
