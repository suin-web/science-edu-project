import { supabase } from '../supabaseClient';

export const normalizePrompt = (prompt: string) => {
  if (!prompt) return "";
  return prompt.trim().toLowerCase().replace(/\s+/g, ' ');
};

// 2. 캐시된 데이터 가져오기
export const getCachedData = async (prompt: string) => {
  if (!prompt) return null;
  const normalized = normalizePrompt(prompt);
  const { data } = await supabase
    .from('simulation_cache')
    .select('extracted_data')
    .eq('user_input', normalized)
    .single();

  return data?.extracted_data || null;
};

// 3. 새로운 결과 캐시에 저장하기
export const saveToCache = async (prompt: string, extractedData: any) => {
  const normalized = normalizePrompt(prompt);
  await supabase.from('simulation_cache').insert([
    { user_input: normalized, extracted_data: extractedData }
  ]);
};