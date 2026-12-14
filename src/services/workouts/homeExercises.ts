import { AnimationExerciseVideo, Exercise } from '../../types';

/**
 * Home exercises with short animated demos (10-second loops rendered with HyperFrames).
 * Clips live in /public/exercise-videos/<file>.mp4.
 */
export const animationVideo = (file: string): AnimationExerciseVideo => ({ provider: 'animation', src: `/exercise-videos/${file}.mp4` });

/** Existing library exercises that also get an animated demo, next to their YouTube video. */
export const ANIMATIONS_FOR_LIBRARY: Record<string, string> = {
  deadbug: 'dead-bug',
  'bicycle-crunch': 'bicycle-crunch',
  'russian-twist': 'russian-twist',
  'mountain-climber': 'mountain-climbers',
  'dumbbell-bicep-curl': 'biceps-curl',
  'hammer-curl': 'hammer-curl',
  'dumbbell-shoulder-press': 'shoulder-press',
  'dumbbell-front-raise': 'front-raise',
  'dumbbell-bent-over-row': 'bent-over-row',
  'rear-delt-fly': 'reverse-fly',
};

type HomeDef = [id: string, nameHe: string, nameEn: string, category: string, muscles: string[], equipment: string[], difficulty: string, movement: string];

const DEFS: HomeDef[] = [
  // core
  ['reverse-crunch', 'כפיפות בטן הפוכות', 'Reverse Crunch', 'core', ['abs'], ['bodyweight'], 'beginner', 'trunk-flexion'],
  ['v-up', 'V-אפ', 'V-Up', 'core', ['abs', 'hip_flexors'], ['bodyweight'], 'intermediate', 'trunk-flexion'],
  ['plank-shoulder-taps', 'פלאנק עם נגיעות כתף', 'Plank Shoulder Taps', 'core', ['core', 'delts'], ['bodyweight'], 'beginner', 'anti-rotation'],
  ['bird-dog', 'בירד דוג', 'Bird Dog', 'core', ['core', 'lower_back'], ['bodyweight'], 'beginner', 'anti-rotation'],
  ['side-plank-hip-dips', 'פלאנק צידי עם הורדות אגן', 'Side Plank Hip Dips', 'core', ['obliques', 'core'], ['bodyweight'], 'intermediate', 'anti-lateral-flexion'],
  ['flutter-kicks', 'בעיטות מספריים', 'Flutter Kicks', 'core', ['abs', 'hip_flexors'], ['bodyweight'], 'beginner', 'anti-extension'],
  ['heel-taps', 'נגיעות עקב', 'Heel Taps', 'core', ['obliques'], ['bodyweight'], 'beginner', 'trunk-flexion-rotation'],
  // arms (light dumbbells)
  ['overhead-triceps-extension', 'פשיטת מרפקים מעל הראש', 'Overhead Triceps Extension', 'arms', ['triceps'], ['dumbbells'], 'beginner', 'elbow-extension'],
  ['triceps-kickback', 'קיקבק ליד אחורית', 'Triceps Kickback', 'arms', ['triceps'], ['dumbbells'], 'beginner', 'elbow-extension'],
  ['dumbbell-lateral-raise', 'הרחקת כתפיים לצדדים', 'Dumbbell Lateral Raise', 'shoulders', ['delts'], ['dumbbells'], 'beginner', 'shoulder-abduction'],
  ['dumbbell-floor-press', 'לחיצת חזה מהרצפה', 'Dumbbell Floor Press', 'chest', ['chest', 'triceps'], ['dumbbells'], 'beginner', 'horizontal-push'],
  // cardio
  ['jumping-jacks', "ג'אמפינג ג'קס", 'Jumping Jacks', 'cardio', ['calves', 'delts'], ['bodyweight'], 'beginner', 'conditioning'],
  ['high-knees', 'הרמות ברכיים', 'High Knees', 'cardio', ['hip_flexors', 'quadriceps'], ['bodyweight'], 'beginner', 'conditioning'],
  ['butt-kicks', 'בעיטות עקב לישבן', 'Butt Kicks', 'cardio', ['hamstrings', 'calves'], ['bodyweight'], 'beginner', 'conditioning'],
  ['skater-jumps', 'קפיצות מחליקים', 'Skater Jumps', 'cardio', ['glutes', 'quadriceps'], ['bodyweight'], 'intermediate', 'conditioning'],
  ['squat-jumps', 'קפיצות סקוואט', 'Squat Jumps', 'cardio', ['quadriceps', 'glutes'], ['bodyweight'], 'intermediate', 'conditioning'],
  ['burpee-no-pushup', 'ברפי בלי שכיבת סמיכה', 'Burpee (No Push-Up)', 'cardio', ['quadriceps', 'core'], ['bodyweight'], 'intermediate', 'conditioning'],
  ['jumping-lunges', "לאנג'ים בקפיצה", 'Jumping Lunges', 'cardio', ['quadriceps', 'glutes'], ['bodyweight'], 'intermediate', 'conditioning'],
  ['seal-jacks', "סיל ג'קס", 'Seal Jacks', 'cardio', ['chest', 'delts'], ['bodyweight'], 'beginner', 'conditioning'],
  ['shadow-boxing', 'אגרופים באוויר', 'Shadow Boxing', 'cardio', ['delts', 'core'], ['bodyweight'], 'beginner', 'conditioning'],
];

/** Clip file names that differ from the exercise id. */
const FILE_FOR: Record<string, string> = {
  'overhead-triceps-extension': 'overhead-triceps',
  'dumbbell-lateral-raise': 'lateral-raise',
  'dumbbell-floor-press': 'floor-press',
  'burpee-no-pushup': 'burpee',
};

export const HOME_EXERCISES: Exercise[] = DEFS.map(([id, nameHe, nameEn, category, primaryMuscles, equipment, difficulty, movementPattern]) => ({
  id, nameHe, nameEn, category, primaryMuscles, equipment, difficulty, movementPattern,
  videos: [animationVideo(FILE_FOR[id] || id)],
}));
