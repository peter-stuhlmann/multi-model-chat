import type { KeyVault } from '../keyVault';

export async function imageGenerate(
  prompt: string,
  provider: string,
  keyVault: KeyVault
): Promise<{ image: string }> {
  switch (provider) {
    case 'openai':
      return openaiImageGen(prompt, keyVault);
    case 'google':
      return googleImageGen(prompt, keyVault);
    default:
      throw new Error(`Image generation not supported for provider: ${provider}`);
  }
}

async function openaiImageGen(
  prompt: string,
  keyVault: KeyVault
): Promise<{ image: string }> {
  const apiKey = keyVault.getKey('openai');
  if (!apiKey) throw new Error('OpenAI API key not configured');

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`OpenAI image generation error ${response.status}: ${errorText}`);
  }

  const json = await response.json();
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error('OpenAI returned no image data');

  return { image: `data:image/png;base64,${b64}` };
}

async function googleImageGen(
  prompt: string,
  keyVault: KeyVault
): Promise<{ image: string }> {
  const apiKey = keyVault.getKey('google');
  if (!apiKey) throw new Error('Google API key not configured');

  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Google image generation error ${response.status}: ${errorText}`);
  }

  const json = await response.json();
  const inlineData = json.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inlineData?.data) throw new Error('Google returned no image data');

  const mime = inlineData.mimeType || 'image/png';
  return { image: `data:${mime};base64,${inlineData.data}` };
}

/** List of providers that support image generation. */
export const IMAGE_PROVIDERS = ['openai', 'google'] as const;
