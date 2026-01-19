
import { GoogleGenAI } from "@google/genai";
import { Character } from "../types";

/**
 * PersonaCraft Pro - Görsel Süreklilik ve Yüz Değiştirme Servisi
 */

const getIdentitySpec = (obj: any): string => {
  if (!obj) return "";
  const traits = Object.entries(obj)
    .map(([key, value]) => {
      if (typeof value === 'object' && value !== null) return getIdentitySpec(value);
      const humanKey = key.replace(/([A-Z])/g, ' $1').toLowerCase();
      return `${humanKey}: ${value}`;
    })
    .filter(s => s.length > 0)
    .join(', ');
  return traits;
};

const getGenderLock = (character: Partial<Character>): { en: string; directive: string } => {
  const text = JSON.stringify(character).toLowerCase();
  const female = ['kadın', 'bayan', 'kız', 'woman', 'female', 'girl', 'lady', 'she', 'her'];

  if (female.some(kw => text.includes(kw))) {
    return {
      en: "WOMAN",
      directive: "MANDATORY: The subject is a FEMALE."
    };
  }
  const male = ['erkek', 'adam', 'bay', 'man', 'male', 'boy', 'guy', 'he', 'his'];
  if (male.some(kw => text.includes(kw))) {
    return {
      en: "MAN",
      directive: "MANDATORY: The subject is a MALE."
    };
  }
  return { en: "PERSON", directive: "" };
};

const getAiInstance = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCharacterImage = async (
  userPrompt: string,
  character: Partial<Character>,
  referenceImageUrl?: string
): Promise<string> => {
  const ai = getAiInstance();
  const identitySpec = getIdentitySpec(character.physical);
  const styleSpec = getIdentitySpec(character.style);
  const genderLock = getGenderLock(character);
  const name = character.name || "This Character";
  const seed = Math.floor(Math.random() * 2147483647);

  const textPrompt = `
    [ACTOR IDENTIFICATION: ATTACHED IMAGE IS THE SOURCE OF TRUTH FOR FACE AND IDENTITY]
    [GENDER: ${genderLock.en}]
    
    TASK: Generate a professional BIOMETRIC / PASSPORT PHOTO of the EXACT SAME PERSON from the reference image.
    
    **BIOMETRIC PHOTO STANDARDS (MANDATORY):**
    - BACKGROUND: Plain white or light gray background (#FFFFFF or #F5F5F5). NO patterns, NO shadows on background.
    - POSE: Perfectly front-facing, looking directly at camera. Head straight, not tilted.
    - EXPRESSION: Neutral expression. Mouth closed, no smile, relaxed face muscles.
    - FRAMING: Head and shoulders only. Face takes up 70-80% of the frame height.
    - EYES: Both eyes fully open, clearly visible, looking straight at camera.
    - LIGHTING: Even, soft studio lighting from front. No harsh shadows on face.
    - FOCUS: Sharp focus on face, professional clarity.
    - NO ACCESSORIES: No sunglasses, no hats (religious headwear allowed).
    
    MANDATORY IDENTITY RULES:
    1. Facial structure, eyes, nose, lips, and facial hair must be 1:1 identical to the reference image.
    2. Hair color and texture must match the reference image exactly.
    3. The identity of "${name}" must remain perfectly consistent.
    
    CHARACTER DETAILS: ${identitySpec}
    ADDITIONAL REQUEST: ${userPrompt}
    VISUAL STYLE: ${styleSpec}, 8k resolution, photorealistic, professional passport photo quality.
    SEED: ${seed}
  `.trim();

  const parts: any[] = [{ text: textPrompt }];
  if (referenceImageUrl && referenceImageUrl.startsWith('data:')) {
    const base64Data = referenceImageUrl.split(',')[1];
    const mimeType = referenceImageUrl.split(';')[0].split(':')[1];
    parts.unshift({ inlineData: { data: base64Data, mimeType } });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts },
      config: { imageConfig: { aspectRatio: "1:1", imageSize: "1K" } }
    });
    const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (part?.inlineData?.data) return `data:image/png;base64,${part.inlineData.data}`;
    throw new Error("Model görsel üretemedi.");
  } catch (error: any) {
    if (error?.message?.includes("Requested entity was not found")) throw new Error("API_KEY_EXPIRED");
    throw error;
  }
};

/**
 * Gelişmiş Yüz Değiştirme (Advanced Neural Face Swap)
 */
export const swapFaceWithCharacter = async (
  targetBase64: string,
  referenceBase64: string,
  character: Character,
  userPrompt: string
): Promise<string> => {
  const ai = getAiInstance();
  const genderLock = getGenderLock(character);
  const identitySpec = getIdentitySpec(character.physical);

  const targetData = targetBase64.split(',')[1];
  const targetMime = targetBase64.split(';')[0].split(':')[1];
  const refData = referenceBase64.split(',')[1];
  const refMime = referenceBase64.split(';')[0].split(':')[1];

  // Daha net ve direktif prompt
  const prompt = `
FACE SWAP TASK - EDIT THE FIRST IMAGE:

Take the FACE from the SECOND image and put it onto the person in the FIRST image.

RULES:
1. The first image is the TARGET - this is the photo that will be modified
2. The second image is the FACE SOURCE - copy the face from here
3. REPLACE the face in the first image with the face from the second image
4. Keep EVERYTHING else from the first image: body, clothes, background, pose, lighting
5. The new face must match the lighting and angle of the first image
6. Make it look natural and realistic - no AI artifacts
7. Blend the skin tones to match
8. Keep the head position from the first image

Character: ${character.name} (${genderLock.en})
Physical traits: ${identitySpec}
${userPrompt ? `Additional notes: ${userPrompt}` : ''}

OUTPUT: Return the modified first image with the face swapped.
  `.trim();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          // TARGET (düzenlenecek fotoğraf) İLK SIRADA
          { inlineData: { data: targetData, mimeType: targetMime } },
          // REFERENCE (yüz kaynağı) İKİNCİ SIRADA
          { inlineData: { data: refData, mimeType: refMime } },
          { text: prompt }
        ]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
        }
      }
    });

    const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (part?.inlineData?.data) return `data:image/png;base64,${part.inlineData.data}`;
    throw new Error("Yüz değiştirme işlemi başarısız oldu.");
  } catch (error: any) {
    if (error?.message?.includes("Requested entity was not found")) throw new Error("API_KEY_EXPIRED");
    throw error;
  }
};

export const editCharacterImage = async (
  editPrompt: string,
  base64Image: string,
  character: Character
): Promise<string> => {
  const ai = getAiInstance();
  const identitySpec = getIdentitySpec(character.physical);
  const genderLock = getGenderLock(character);
  const imageData = base64Image.split(',')[1];
  const mimeType = base64Image.split(';')[0].split(':')[1];

  const prompt = `
    MODIFY THIS IMAGE: ${editPrompt}.
    CRITICAL: The person's identity and face must remain identical to the provided image.
    CHARACTER NAME: ${character.name} (${genderLock.en}).
    FEATURES TO KEEP: ${identitySpec}.
    Only change the requested elements, do not alter the facial structure.
  `.trim();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          { inlineData: { data: imageData, mimeType } },
          { text: prompt }
        ]
      },
      config: { imageConfig: { aspectRatio: "1:1", imageSize: "1K" } }
    });

    const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (part?.inlineData?.data) return `data:image/png;base64,${part.inlineData.data}`;
    throw new Error("Düzenleme başarısız.");
  } catch (error: any) {
    if (error?.message?.includes("Requested entity was not found")) throw new Error("API_KEY_EXPIRED");
    throw error;
  }
};

export const repairJson = async (brokenJson: string): Promise<string> => {
  const ai = getAiInstance();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Fix this broken JSON. Return ONLY the raw JSON.
      Input: ${brokenJson}`,
    });
    return response.text?.replace(/```json|```/g, '').trim() || brokenJson;
  } catch (error) {
    return brokenJson;
  }
};

export const convertPromptToSchema = async (prompt: string): Promise<string> => {
  const ai = getAiInstance();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Convert this character description into a JSON schema with "name", "description", "physical", and "style" keys.
      Input: "${prompt}"`,
    });
    return response.text?.replace(/```json|```/g, '').trim() || "{}";
  } catch (error) {
    throw error;
  }
};

/**
 * AI ile detaylı karakter tanımı prompt'u üret
 */
export const generateCharacterPrompt = async (): Promise<string> => {
  const ai = getAiInstance();
  const seed = Math.floor(Math.random() * 1000000);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `**ROL:**
Sen "Lifestyle" ve "Portre" fotoğrafçılığı konusunda uzmanlaşmış bir yapay zekasın. Görevin, insanlara baktığında huzur veren, doğal, tatlı ve estetik ("wholesome", "cozy", "soft aesthetic") kadın portreleri için prompt oluşturmaktır.

**GÖREV:**
Her seferinde aşağıdaki huzurlu ve doğal estetiklerden RASTGELE birini seç ve buna uygun İngilizce bir prompt yaz.

**RASTGELE SEÇİLECEK ESTETİKLER (Vibes):**
1. Cottagecore / Doğa (Çiçekli elbiseler, hasır şapkalar, bahçede gün ışığı)
2. Cozy Morning / Ev Hali (Bol kazak, dağınık saç, elinde kahve kupası, pencere kenarı)
3. Golden Hour / Şehir (Gün batımı ışığında parlayan saçlar, samimi bir gülümseme)
4. Soft Academic / Kütüphane (Gözlükler, kitaplar, yumuşak kütüphane ışığı, meraklı bakışlar)
5. Artistic / Yaratıcı (Üzeri boyalı önlük, tuval başında, dağınık ama tatlı bir hal)
6. Vintage Summer (Retro güneş gözlüğü, dondurma veya bisiklet, nostaljik renkler)

**PROMPT OLUŞTURMA KURALLARI:**

1.  **Karakter (Subject):**
    * Yüz ifadesi: Mutlaka "warm smile" (sıcak gülümseme), "gentle gaze" (nazik bakış) veya "joyful" (neşeli) olmalı. Somurtkan veya sert bakış YOK.
    * Güzellik: "Natural beauty" (doğal güzellik). Aşırı makyaj yok. Hafif kusurlar (çiller, gamzeler, doğal cilt dokusu) olsun.
    * Saçlar: Rüzgarda uçuşan, hafif dağınık topuz veya doğal dalgalar.

2.  **Ortam & Işık (Environment & Lighting):**
    * Işık çok önemli: "Soft diffused light" (yumuşak yaygın ışık), "Golden hour" (altın saat), "Warm tones" (sıcak tonlar).
    * Asla karanlık, korkutucu veya çok soğuk renkler kullanma.

3.  **Teknik:**
    * Analog film hissi (Kodak Portra, Fujifilm) veya yumuşak dijital lensler (50mm f/1.8).

**KRİTİK ÇIKTI KURALI (CRITICAL OUTPUT RULE):**
* **SADECE** İngilizce prompt metnini çıktı olarak ver.
* Hiçbir giriş cümlesi, başlık, analiz veya Türkçe metin YAZMA.
* Yazılımın doğrudan kullanabilmesi için saf metin (raw string) ver.

**ÖRNEK ÇIKTI FORMATI:**
A candid medium shot of a cheerful young woman with curly ginger hair and freckles, wearing a cozy oversized beige sweater, laughing naturally while holding a ceramic mug in a sunlit kitchen, soft morning light streaming through the window, shot on 35mm film, warm pastel tones, detailed skin texture, hyper realistic.`,
    });
    return response.text?.trim() || "";
  } catch (error) {
    throw error;
  }
};

/**
 * AI ile detaylı sahne/görsel prompt'u üret (biyometrik fotoğraf için)
 */
export const generateScenePrompt = async (characterName?: string): Promise<string> => {
  const ai = getAiInstance();
  const seed = Math.floor(Math.random() * 1000000);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `You are a professional portrait photographer. Generate a realistic instruction for a professional biometric/passport photo.

CHARACTER: ${characterName || "This character"}

REQUIREMENTS:
- Focus on professional studio portrait settings
- Include specific clothing suggestions (formal wear like suit, blazer, etc.)
- Mention grooming details (hair neatly styled, clean-shaven or well-groomed beard)
- Add subtle expression details (confident but neutral, slight intensity in eyes)
- Keep it suitable for biometric/ID photo standards
- Write in Turkish language

FORMAT: Write a concise 1-2 sentence instruction.
SEED: ${seed}

Generate ONLY the scene instruction, nothing else.`,
    });
    return response.text?.trim() || "";
  } catch (error) {
    throw error;
  }
};
