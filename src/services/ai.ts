import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export async function* streamText(prompt: string) {
  const response = await ai.models.generateContentStream({
    model: 'gemini-3.1-pro-preview',
    contents: prompt,
  });
  for await (const chunk of response) {
    yield chunk.text;
  }
}

export async function generateSvg(prompt: string, animated: boolean = false) {
  const sysPrompt = animated 
    ? "You are an expert SVG animator. Generate ONLY valid SVG code. Use <animate>, <animateTransform>, or CSS within <style> tags to create engaging animations. Ensure the SVG has a viewBox and width/height set to 100%. Do not include markdown formatting like ```svg, just the raw SVG string."
    : "You are an expert SVG designer. Generate ONLY valid SVG code. Ensure the SVG has a viewBox and width/height set to 100%. Do not include markdown formatting like ```svg, just the raw SVG string.";
    
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: prompt,
    config: {
      systemInstruction: sysPrompt,
    }
  });
  
  let text = response.text || '';
  const svgMatch = text.match(/<svg[\s\S]*<\/svg>/i);
  if (svgMatch) {
    text = svgMatch[0];
  } else {
    text = text.replace(/```[a-z]*\n?/gi, '').replace(/```\n?/g, '').trim();
  }
  return text;
}

export async function editContent(type: 'text' | 'svg', currentContent: string, prompt: string) {
    const sysPrompt = type === 'svg' 
        ? "You are an expert SVG editor. Modify the provided SVG code based on the user's request. Return ONLY the raw SVG code, no markdown formatting. Ensure it has a viewBox and width/height 100%."
        : "You are an expert text editor. Modify the provided text based on the user's request. Return ONLY the modified text.";
        
    const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: `Original content:\n${currentContent}\n\nUser request: ${prompt}`,
        config: {
            systemInstruction: sysPrompt
        }
    });
    
    let text = response.text || '';
    if (type === 'svg') {
        const svgMatch = text.match(/<svg[\s\S]*<\/svg>/i);
        if (svgMatch) {
            text = svgMatch[0];
        } else {
            text = text.replace(/```[a-z]*\n?/gi, '').replace(/```\n?/g, '').trim();
        }
    }
    return text;
}
