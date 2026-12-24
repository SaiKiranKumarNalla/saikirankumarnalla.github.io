// Marks of the AI tools and GPU services CASSOULET can connect to. Names and marks belong to their owners; no affiliation is implied.
const IN = '/media/veritomix/ai/';
const MARK = {
  'Claude Code': ['claude', '#d97757'], Codex: ['openai', ''], 'Gemini CLI': ['googlegemini', '#8e75f2'], OpenCode: ['opencode'], 'Mistral Vibe': ['mistral', '#ff7000'], Antigravity: ['antigravity'],
  Ollama: ['ollama', ''], 'Google Colab': ['googlecolab', '#f9ab00'], 'Google Cloud': ['googlecloud', '#4285f4'], Kaggle: ['kaggle', '#20beff'],
};
export const logo = (name) => {
  const [file, colour] = MARK[name] || [];
  if (!file) return `<i class="lg lg-t" aria-hidden="true">${name[0]}</i>`;
  return colour === undefined ? `<img class="lg" src="${IN}${file}.svg" alt="" width="24" height="24">` : `<i class="lg" aria-hidden="true" style="--m:url(${IN}${file}.svg)${colour ? `;--mc:${colour}` : ''}"></i>`;
};
