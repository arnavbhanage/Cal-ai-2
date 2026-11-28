export const workoutPresets = [
  { name: 'Push', exercises: ['Bench Press', 'Overhead Press'] },
  { name: 'Pull', exercises: ['Barbell Row', 'Pull-Up', 'Biceps Curl'] },
  { name: 'Legs', exercises: ['Squat', 'Deadlift', 'Lunge'] },
  { name: 'Upper', exercises: ['Bench Press', 'Barbell Row', 'Overhead Press', 'Pull-Up'] },
  { name: 'Lower', exercises: ['Squat', 'Deadlift', 'Lunge'] },
  { name: 'Full Body', exercises: ['Squat', 'Bench Press', 'Barbell Row'] },
] as const;
