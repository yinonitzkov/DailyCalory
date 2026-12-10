import type { UserFoodMemory } from '../types';

export function withoutLegacyCoffeeExample(memories: UserFoodMemory[]): UserFoodMemory[] {
  return memories.filter((memory) => !(
    memory.id === 'mem-1' &&
    memory.triggerName === 'קפה' &&
    memory.resolvedDescription === 'קפה עם 60 מ״ל חלב 3%' &&
    memory.notes === 'הגדרת קפה מותאמת אישית'
  ));
}
