/* ═══ RÉGLAGES DE L'AGENT — tout ce qui se modifie facilement est ici ═══ */
export const REGLAGES = {
  etapesParPassage: 3,        // étapes traitées à chaque réveil (1 = prudent, 5 = rapide mais gourmand en quota)
  dureeMaxMinutes: 25,        // l'agent n'entame plus d'étape après ce délai
  reparations: 2,             // tentatives de correction quand le test échoue
  essaisParEtape: 3,          // passages ratés avant d'abandonner une étape et de continuer
  relectures: 2,              // relectures finales qui peuvent ajouter des améliorations (0 = aucune)
  etapesMax: 14,              // taille maximale d'un plan
  fichiersParEtape: 12,
  tailleMaxFichier: 400000,   // caractères
  suites: 5,                  // relances quand une réponse est coupée avant la fin
};
/* Moteurs essayés dans l'ordre, via ton Worker. « contexte » = caractères de code envoyés au maximum.
   Seulement du gratuit. Un moteur en panne ou à court de quota est sauté jusqu'au prochain passage. */
export const MOTEURS = [
  { route: 'mistral-code',    contexte: 120000 },
  { route: 'gemini-text',     contexte: 200000, gemini: true },
  { route: 'zai',             contexte: 120000, modeles: ['glm-4.7-flash', 'glm-4.5-flash'] },
  { route: 'openrouter-code', contexte: 120000 },
  { route: 'nvidia',          contexte: 60000 },
  { route: 'google',          contexte: 100000, modeles: ['gemma-4-31b-it', 'gemma-4-26b-a4b-it'], maxTokens: 6000 },
  { route: 'groq',            contexte: 12000, modeles: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b'] },
];
