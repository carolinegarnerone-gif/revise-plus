import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface IncomingImage {
  dataUrl: string;
  name?: string;
}

interface CoursePayload {
  subjectName?: string;
  courseTitle?: string;
  courseContent?: string;
  images?: IncomingImage[];
}

function buildMultimodalInput(
  payload: CoursePayload,
  instructionText: string
): Array<
  | { type: 'text'; text: string }
  | { type: 'image'; mime_type: string; data: string }
> {
  const blocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
  > = [];

  const safeImages = Array.isArray(payload.images)
    ? payload.images.slice(0, 6)
    : [];

  for (const img of safeImages) {
    if (!img || typeof img.dataUrl !== 'string') continue;
    const match = img.dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) continue;
    blocks.push({
      type: 'image',
      mime_type: match[1],
      data: match[2],
    });
  }

  const subjectLine = (payload.subjectName || 'Matière générale').slice(0, 120);
  const titleLine = (payload.courseTitle || 'Cours sans titre').slice(0, 200);
  const contentLine = (payload.courseContent || '').slice(0, 24000);

  const courseContext = [
    `Matière : ${subjectLine}`,
    `Titre du cours : ${titleLine}`,
    contentLine
      ? `Contenu écrit du cours :\n${contentLine}`
      : safeImages.length > 0
      ? 'Aucun texte saisi : analyse attentivement les photos jointes du cahier/tableau.'
      : 'Contenu textuel très court : base-toi sur le titre et la matière au niveau collège (3e / Brevet).',
    safeImages.length > 0
      ? `(${safeImages.length} photo(s) de cours jointe(s) ci-dessus : extrais aussi les informations visibles dessus.)`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  blocks.push({
    type: 'text',
    text: `${courseContext}\n\n---\n\n${instructionText}`,
  });

  return blocks;
}

function handleGeminiError(res: Response, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'MISSING_API_KEY') {
    res.status(503).json({
      error:
        "La clé API Gemini n'est pas configurée dans l'environnement. Vérifie le panneau Secrets.",
    });
    return;
  }
  if (
    message.includes('PERMISSION_DENIED') ||
    message.includes('API_KEY_INVALID') ||
    message.includes('403')
  ) {
    res.status(403).json({
      error:
        "Clé API Gemini invalide ou non autorisée. Vérifie le panneau Settings > Secrets.",
    });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error:
        'Limite de requêtes atteinte temporairement. Patiente quelques instants avant de réessayer.',
    });
    return;
  }
  if (message.includes('NOT_FOUND') || message.includes('404')) {
    console.error('Gemini 404 error:', err);
    res.status(502).json({
      error:
        'Le modèle demandé est momentanément indisponible. Réessaie dans quelques instants.',
    });
    return;
  }
  console.error('Gemini API error:', err);
  res.status(500).json({
    error:
      'Impossible de générer le support pour le moment. Réessaie dans quelques secondes.',
  });
}

function parseJsonResponse<T>(raw: string | undefined): T {
  const text = (raw ?? '').trim();
  if (!text) {
    throw new Error('Réponse vide du modèle.');
  }
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

async function runJsonInteraction<T>(
  input: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
  >,
  systemInstruction: string,
  schema: Record<string, unknown>
): Promise<T> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    input,
    system_instruction: systemInstruction,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
  });
  return parseJsonResponse<T>(interaction.output_text);
}

const SYSTEM_BASE =
  'Tu es un professeur de collège bienveillant et rigoureux en France qui prépare des élèves de 4e/3e au Diplôme National du Brevet. Tu réponds toujours en français clair, précis, structuré et adapté aux collégiens. Tu analyses à la fois le texte et les éventuelles photos jointes.';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // 1. Fiche de révision intelligente
  app.post('/api/revise/fiche', async (req: Request, res: Response) => {
    try {
      const payload = req.body as CoursePayload;
      const input = buildMultimodalInput(
        payload,
        'Génère une fiche de révision structurée pour réviser ce cours (niveau 3e / Brevet) avec : un résumé court ("L\'essentiel à retenir"), la liste des notions clés, les définitions importantes, et les formules/dates/personnages/règles clés.'
      );
      const data = await runJsonInteraction(input, SYSTEM_BASE, {
        type: 'object',
        properties: {
          title: { type: 'string' },
          essentialSummary: { type: 'string' },
          keyConcepts: { type: 'array', items: { type: 'string' } },
          definitions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                term: { type: 'string' },
                definition: { type: 'string' },
              },
              required: ['term', 'definition'],
            },
          },
          formulasOrDates: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'string' },
              },
              required: ['label', 'value'],
            },
          },
        },
        required: [
          'title',
          'essentialSummary',
          'keyConcepts',
          'definitions',
          'formulasOrDates',
        ],
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 2. Flashcards (8 à 12 cartes)
  app.post('/api/revise/flashcards', async (req: Request, res: Response) => {
    try {
      const payload = req.body as CoursePayload;
      const input = buildMultimodalInput(
        payload,
        'Crée entre 8 et 12 flashcards (cartes mémoire) efficaces pour réviser ce cours. Recto : une question courte ou une notion. Verso : une réponse claire, concise et exacte adaptée à un collégien.'
      );
      const data = await runJsonInteraction(input, SYSTEM_BASE, {
        type: 'object',
        properties: {
          cards: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                front: { type: 'string' },
                back: { type: 'string' },
              },
              required: ['front', 'back'],
            },
          },
        },
        required: ['cards'],
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3. Quiz personnalisé
  app.post('/api/revise/quiz', async (req: Request, res: Response) => {
    try {
      const payload = req.body as CoursePayload & {
        count?: number;
        difficulty?: 'facile' | 'moyen' | 'brevet';
      };
      const rawCount = Number(payload.count || 5);
      const count = [5, 10, 20].includes(rawCount) ? rawCount : 5;
      const difficulty =
        payload.difficulty === 'facile' || payload.difficulty === 'brevet'
          ? payload.difficulty
          : 'moyen';

      const difficultyDesc =
        difficulty === 'facile'
          ? 'Facile (questions directes de mémorisation et définitions simples)'
          : difficulty === 'brevet'
          ? 'Brevet (niveau exigeant 3e, compréhension, application, pièges fréquents)'
          : 'Moyen (mélange de compréhension et de notions clés)';

      const input = buildMultimodalInput(
        payload,
        `Génère exactement ${count} questions de quiz sur ce cours.\nDifficulté : ${difficultyDesc}.\nAlterne principalement des QCM (type "qcm", 4 choix plausibles dans options) et environ 25% de questions courtes (type "courte", options vide []).\nPour chaque question, fournis : un indice utile sans donner la réponse (hint), la réponse exacte (correctAnswer qui doit correspondre exactement à l'un des choix pour un QCM), une explication bienveillante pour corriger l'élève (explanation), et le nom court de la notion évaluée (concept).`
      );
      const data = await runJsonInteraction(input, SYSTEM_BASE, {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['qcm', 'courte'] },
                question: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                correctAnswer: { type: 'string' },
                hint: { type: 'string' },
                explanation: { type: 'string' },
                concept: { type: 'string' },
              },
              required: [
                'type',
                'question',
                'options',
                'correctAnswer',
                'hint',
                'explanation',
                'concept',
              ],
            },
          },
        },
        required: ['questions'],
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 4. Schéma récapitulatif (carte mentale, frise ou tableau)
  app.post('/api/revise/schema', async (req: Request, res: Response) => {
    try {
      const payload = req.body as CoursePayload & {
        preferredType?: 'auto' | 'mindmap' | 'timeline' | 'comparison';
      };
      const pref = payload.preferredType || 'auto';
      const typeInstruction =
        pref === 'auto'
          ? 'Choisis automatiquement le format le plus pertinent selon la nature du cours : "timeline" si le cours contient surtout des dates/étapes chronologiques, "comparison" s’il oppose plusieurs notions/éléments, ou "mindmap" (carte mentale) sinon.'
          : `Utilise obligatoirement le format "${pref}".`;

      const input = buildMultimodalInput(
        payload,
        `Génère un schéma structuré clair et coloré au format JSON pour récapituler ce cours (niveau collège / Brevet).\n${typeInstruction}\n- Pour "mindmap" : renseigne "center" (sujet central) et "branches" (3 à 6 branches colorées contenant chacune 2 à 4 notions clés dans "items").\n- Pour "timeline" : renseigne "events" (4 à 7 étapes chronologiques avec "date", "title", "description").\n- Pour "comparison" : renseigne "columns" (2 à 3 colonnes comparées) et "rows" (3 à 6 lignes avec "criterion" et "values").\nPour les couleurs de branches, utilise uniquement des codes hex vifs : #2563EB, #F43F5E, #7C3AED, #F59E0B, #06B6D4, #10B981.`
      );
      const raw = await runJsonInteraction<Record<string, unknown>>(
        input,
        SYSTEM_BASE,
        {
          type: 'object',
          properties: {
            schemaType: {
              type: 'string',
              enum: ['mindmap', 'timeline', 'comparison'],
            },
            title: { type: 'string' },
            subtitle: { type: 'string' },
            center: { type: 'string' },
            branches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  color: { type: 'string' },
                  items: { type: 'array', items: { type: 'string' } },
                },
                required: ['label', 'color', 'items'],
              },
            },
            events: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  date: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                },
                required: ['date', 'title', 'description'],
              },
            },
            columns: { type: 'array', items: { type: 'string' } },
            rows: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  criterion: { type: 'string' },
                  values: { type: 'array', items: { type: 'string' } },
                },
                required: ['criterion', 'values'],
              },
            },
          },
          required: ['schemaType', 'title', 'subtitle'],
        }
      );

      res.json({
        schemaType:
          raw.schemaType === 'timeline' || raw.schemaType === 'comparison'
            ? raw.schemaType
            : 'mindmap',
        title: typeof raw.title === 'string' ? raw.title : payload.courseTitle || 'Schéma du cours',
        subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : '',
        center:
          typeof raw.center === 'string'
            ? raw.center
            : typeof raw.title === 'string'
            ? raw.title
            : payload.courseTitle || 'Idée centrale',
        branches: Array.isArray(raw.branches) ? raw.branches : [],
        events: Array.isArray(raw.events) ? raw.events : [],
        columns: Array.isArray(raw.columns) ? raw.columns : [],
        rows: Array.isArray(raw.rows) ? raw.rows : [],
      });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 5. Résumé du soir oralisé
  app.post(
    '/api/revise/evening-summary',
    async (req: Request, res: Response) => {
      try {
        const payload = req.body as CoursePayload;
        const input = buildMultimodalInput(
          payload,
          'Rédige un "Résumé du soir" oralisé d’environ 120 à 180 mots, comme si un professeur calme et encourageant racontait l’essentiel du cours à voix haute avant de dormir. Utilise des phrases courtes, naturelles à l’oral, sans puces ni symboles markdown ni astérisques.'
        );
        const ai = getAiClient();
        const interaction = await ai.interactions.create({
          model: MODEL,
          input,
          system_instruction: SYSTEM_BASE,
          store: false,
          generation_config: { thinking_level: 'low' },
        });
        res.json({ text: (interaction.output_text ?? '').trim() });
      } catch (err) {
        handleGeminiError(res, err);
      }
    }
  );

  // 6. Génération d'extrait de dictée adapté
  app.post('/api/revise/dictation', async (req: Request, res: Response) => {
    try {
      const payload = req.body as CoursePayload;
      const input = buildMultimodalInput(
        payload,
        'Prépare une courte dictée pédagogique de 4 à 5 phrases simples et naturelles en français basée sur les notions et le vocabulaire de ce cours. Chaque phrase doit être agréable à écouter à voix haute et utile pour réviser le Brevet.'
      );
      const data = await runJsonInteraction(input, SYSTEM_BASE, {
        type: 'object',
        properties: {
          title: { type: 'string' },
          sentences: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'sentences'],
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 7. Correction intelligente de dictée
  app.post(
    '/api/revise/dictation-correct',
    async (req: Request, res: Response) => {
      try {
        const { expectedSentence, studentAnswer } = req.body as {
          expectedSentence?: string;
          studentAnswer?: string;
        };
        if (
          typeof expectedSentence !== 'string' ||
          typeof studentAnswer !== 'string'
        ) {
          res.status(400).json({ error: 'Phrase attendue ou saisie manquante.' });
          return;
        }
        const ai = getAiClient();
        const interaction = await ai.interactions.create({
          model: MODEL,
          input: `Compare la phrase dictée attendue et ce que l'élève a écrit.\n\nPhrase attendue : "${expectedSentence.slice(0, 800)}"\nRéponse de l'élève : "${studentAnswer.slice(0, 800)}"\n\nIdentifie toutes les fautes d'orthographe, d'accords, d'accents ou mots manquants/en trop. Sois indulgent sur la ponctuation mineure si le sens est bon, mais relève chaque mot mal orthographié. Donne une explication simple de niveau collège pour chaque erreur.`,
          system_instruction: SYSTEM_BASE,
          store: false,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                isPerfect: { type: 'boolean' },
                score: { type: 'integer' },
                encouragement: { type: 'string' },
                correctedSentence: { type: 'string' },
                mistakes: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      written: { type: 'string' },
                      expected: { type: 'string' },
                      explanation: { type: 'string' },
                    },
                    required: ['written', 'expected', 'explanation'],
                  },
                },
              },
              required: [
                'isPerfect',
                'score',
                'encouragement',
                'correctedSentence',
                'mistakes',
              ],
            },
          },
        });
        const data = parseJsonResponse(interaction.output_text);
        res.json(data);
      } catch (err) {
        handleGeminiError(res, err);
      }
    }
  );

  // Mount Vite in dev or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Révise+ server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
