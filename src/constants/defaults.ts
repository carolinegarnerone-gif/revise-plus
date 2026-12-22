import { MoodId, Subject, SubjectIconKey } from '../types';

export const DEFAULT_SUBJECTS: Subject[] = [
  {
    id: 'math',
    name: 'Mathématiques',
    color: '#2563EB', // Bleu vif
    icon: 'calculator',
    isDefault: true,
  },
  {
    id: 'francais',
    name: 'Français',
    color: '#F43F5E', // Rouge / corail
    icon: 'book-open',
    isDefault: true,
  },
  {
    id: 'anglais',
    name: 'Anglais',
    color: '#7C3AED', // Violet
    icon: 'globe',
    isDefault: true,
  },
  {
    id: 'histoire-geo',
    name: 'Histoire-Géographie',
    color: '#F59E0B', // Orange ambré
    icon: 'landmark',
    isDefault: true,
  },
  {
    id: 'physique-chimie',
    name: 'Physique-Chimie',
    color: '#06B6D4', // Cyan
    icon: 'flask',
    isDefault: true,
  },
  {
    id: 'svt',
    name: 'SVT',
    color: '#10B981', // Vert émeraude
    icon: 'leaf',
    isDefault: true,
  },
  {
    id: 'technologie',
    name: 'Technologie',
    color: '#4F46E5', // Indigo
    icon: 'cpu',
    isDefault: true,
  },
];

export const SUBJECT_SUGGESTIONS: Array<{
  name: string;
  color: string;
  icon: SubjectIconKey;
}> = [
  { name: 'Arts plastiques', color: '#DB2777', icon: 'palette' },
  { name: 'Musique', color: '#9333EA', icon: 'music' },
  { name: 'Italien', color: '#16A34A', icon: 'languages' },
  { name: 'Espagnol', color: '#EA580C', icon: 'languages' },
];

export const COLOR_PALETTE: Array<{ name: string; hex: string }> = [
  { name: 'Bleu', hex: '#2563EB' },
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Violet', hex: '#7C3AED' },
  { name: 'Pourpre', hex: '#9333EA' },
  { name: 'Rose', hex: '#E11D48' },
  { name: 'Magenta', hex: '#DB2777' },
  { name: 'Orange', hex: '#EA580C' },
  { name: 'Ambre', hex: '#D97706' },
  { name: 'Émeraude', hex: '#059669' },
  { name: 'Vert', hex: '#16A34A' },
  { name: 'Cyan', hex: '#0891B2' },
  { name: 'Ardoise', hex: '#475569' },
];

export const ICON_CHOICES: Array<{ key: SubjectIconKey; label: string }> = [
  { key: 'calculator', label: 'Calcul' },
  { key: 'book-open', label: 'Livre' },
  { key: 'globe', label: 'Langue' },
  { key: 'landmark', label: 'Histoire' },
  { key: 'flask', label: 'Chimie' },
  { key: 'leaf', label: 'Nature' },
  { key: 'cpu', label: 'Tech' },
  { key: 'palette', label: 'Art' },
  { key: 'music', label: 'Musique' },
  { key: 'languages', label: 'LV2' },
  { key: 'compass', label: 'Géo' },
  { key: 'pen-tool', label: 'Écriture' },
  { key: 'dumbbell', label: 'Sport' },
  { key: 'atom', label: 'Physique' },
  { key: 'graduation-cap', label: 'Général' },
];

export const MOOD_OPTIONS: Array<{
  id: MoodId;
  label: string;
  description: string;
  advice: string;
  actionTip: string;
}> = [
  {
    id: 'motive',
    label: 'Motivé',
    description: 'Prêt à avancer',
    advice:
      'Profite de ton énergie pour attaquer le chapitre le plus exigeant en premier (Maths, Physique ou rédaction).',
    actionTip: 'Objectif conseillé : 25 min concentré + 5 min de pause.',
  },
  {
    id: 'fatigue',
    label: 'Fatigué',
    description: 'Besoin de douceur',
    advice:
      'Ne force pas sur un nouveau chapitre complexe. Relis une leçon courte, vérifie tes devoirs de demain et couche-toi tôt.',
    actionTip: 'Objectif conseillé : 15 min de relecture active, puis repos.',
  },
  {
    id: 'stresse',
    label: 'Stressé',
    description: 'Un peu dépassé',
    advice:
      'Respire tranquillement et découpe le travail en tout petits pas. Une seule tâche à la fois suffit pour reprendre le contrôle.',
    actionTip: 'Objectif conseillé : choisis 1 seul devoir prioritaire et commence par la consigne.',
  },
];

export interface RevisionToolSlot {
  id: 'fiche' | 'flashcards' | 'quiz' | 'dictee' | 'schema';
  title: string;
  subtitle: string;
  description: string;
}

export const REVISION_TOOL_SLOTS: RevisionToolSlot[] = [
  {
    id: 'fiche',
    title: 'Fiche de révision',
    subtitle: 'Synthèse structurée',
    description:
      'Regroupera automatiquement les définitions, formules et points essentiels de ce cours au format fiche Brevet.',
  },
  {
    id: 'flashcards',
    title: 'Flashcards',
    subtitle: 'Cartes mémoire',
    description:
      'Permettra de réviser les notions clés sous forme de cartes recto-verso à retourner pour mémoriser durablement.',
  },
  {
    id: 'quiz',
    title: 'Quiz',
    subtitle: 'Auto-évaluation',
    description:
      'Proposera des questions à choix multiples et réponses courtes pour tester ce que tu as vraiment retenu.',
  },
  {
    id: 'dictee',
    title: 'Écouter / Dictée',
    subtitle: 'Révision audio',
    description:
      'Donnera accès à une lecture à voix haute du cours et à des exercices de dictée ciblés.',
  },
  {
    id: 'schema',
    title: 'Schéma',
    subtitle: 'Carte mentale',
    description:
      'Affichera une vue visuelle claire reliant les idées principales et les exemples du chapitre.',
  },
];

export interface MethodStep {
  step: number;
  title: string;
  question: string;
  placeholder: string;
  checks: string[];
  generalTip: string;
}

export const HOMEWORK_METHOD_STEPS: MethodStep[] = [
  {
    step: 1,
    title: 'Lire et décoder la consigne',
    question: 'Que te demande-t-on exactement de faire ?',
    placeholder: 'Reformule la consigne avec tes propres mots...',
    checks: [
      'J’ai repéré les verbes d’action (expliquer, calculer, justifier, rédiger…).',
      'J’ai noté le format attendu (phrase complète, calcul détaillé, schéma…).',
      'J’ai vérifié toutes les sous-questions pour ne rien oublier.',
    ],
    generalTip:
      'Un élève qui reformule la consigne dans sa tête évite déjà la majorité des hors-sujets.',
  },
  {
    step: 2,
    title: 'Retrouver les notions du cours',
    question: 'Quelles règles, formules ou idées du cours sont utiles ici ?',
    placeholder: 'Liste les mots-clés, dates, formules ou règles liées...',
    checks: [
      'J’ai ouvert mon cahier ou mon cours correspondant dans Révise+.',
      'J’ai identifié la définition, la règle ou la méthode principale.',
      'J’ai regardé un exemple fait en classe qui ressemble à cet exercice.',
    ],
    generalTip:
      'L’exercice n’est presque jamais une surprise : il réutilise un outil déjà vu en classe.',
  },
  {
    step: 3,
    title: 'Préparer son brouillon',
    question: 'Quelles étapes vas-tu suivre pour arriver au résultat ?',
    placeholder: 'Écris ton plan ou les premières étapes de ton raisonnement...',
    checks: [
      'J’ai classé mes idées ou mes étapes dans un ordre logique.',
      'J’ai repéré les données connues et ce que je cherche.',
      'J’ai essayé une première piste sans avoir peur de me tromper.',
    ],
    generalTip:
      'Un brouillon ne sert pas à être joli : il libère ton cerveau pour réfléchir sereinement.',
  },
  {
    step: 4,
    title: 'Rédiger ou résoudre clairement',
    question: 'Rédige maintenant ta propre réponse étape par étape.',
    placeholder: 'Note un point à soigner dans ta rédaction finale...',
    checks: [
      'J’explique comment j’ai trouvé ma réponse (et pas seulement le résultat).',
      'J’utilise le vocabulaire précis de la matière.',
      'Ma présentation est claire, aérée et lisible.',
    ],
    generalTip:
      'Au Brevet, le raisonnement expliqué rapporte souvent autant de points que le résultat final.',
  },
  {
    step: 5,
    title: 'Vérifier et relire',
    question: 'Ta réponse répond-elle vraiment à la question ?',
    placeholder: 'Vérifie un dernier détail (unité, accord, date, signe)...',
    checks: [
      'J’ai relu la consigne de départ et ma réponse y répond bien.',
      'J’ai vérifié les unités, les signes, la conjugaison et l’orthographe.',
      'Mon travail est prêt à être rangé dans mon sac.',
    ],
    generalTip:
      'Prendre 2 minutes pour relire transforme souvent une bonne copie en très bonne copie.',
  },
];

export const SUBJECT_METHOD_TIPS: Record<string, string> = {
  math: 'Astuce Maths : vérifie les unités, pose clairement les données connues et teste si ton résultat est cohérent (ordre de grandeur).',
  francais:
    'Astuce Français : appuie chaque idée sur un mot ou une citation précise du texte, puis relis tes accords sujet-verbe.',
  anglais:
    'Astuce Anglais : vérifie le temps de ta phrase (passé, présent, futur) et n’oublie pas le -s à la 3e personne du singulier.',
  'histoire-geo':
    'Astuce Histoire-Géo : situe toujours la date, le lieu et les acteurs principaux avant d’expliquer les causes et conséquences.',
  'physique-chimie':
    'Astuce Physique-Chimie : écris la formule littérale avant de remplacer par les chiffres, et note toujours l’unité finale.',
  svt: 'Astuce SVT : distingue ce que tu observes dans le document (« Je vois que… ») de ce que tu déduis (« Or, je sais que… Donc… »).',
  technologie:
    'Astuce Technologie : relie chaque fonction technique à la solution choisie et au besoin de l’utilisateur.',
};
