import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

const migrations = [
  `CREATE TABLE preferences (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE goals (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, amount REAL NOT NULL CHECK(amount >= 0), effective_date TEXT NOT NULL, UNIQUE(kind, effective_date));
   CREATE INDEX goals_by_date ON goals(kind, effective_date);`,
  `CREATE TABLE foods (id INTEGER PRIMARY KEY, name TEXT NOT NULL CHECK(length(trim(name)) > 0), brand TEXT, source TEXT NOT NULL DEFAULT 'manual', favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
   CREATE TABLE food_servings (id INTEGER PRIMARY KEY, food_id INTEGER NOT NULL REFERENCES foods(id) ON DELETE CASCADE, label TEXT NOT NULL, grams REAL CHECK(grams > 0), calories REAL NOT NULL CHECK(calories >= 0), protein REAL CHECK(protein >= 0), carbs REAL CHECK(carbs >= 0), fat REAL CHECK(fat >= 0), fiber REAL CHECK(fiber >= 0));`,
  `CREATE TABLE recipes (id INTEGER PRIMARY KEY, name TEXT NOT NULL, servings REAL NOT NULL CHECK(servings > 0));
   CREATE TABLE recipe_ingredients (id INTEGER PRIMARY KEY, recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE, food_serving_id INTEGER NOT NULL REFERENCES food_servings(id), quantity REAL NOT NULL CHECK(quantity > 0));
   CREATE TABLE meal_entries (id INTEGER PRIMARY KEY, local_date TEXT NOT NULL, meal TEXT NOT NULL CHECK(meal IN ('breakfast','lunch','dinner','snacks')), food_name TEXT NOT NULL, serving_label TEXT NOT NULL, quantity REAL NOT NULL CHECK(quantity > 0), calories REAL NOT NULL CHECK(calories >= 0), protein REAL CHECK(protein >= 0), carbs REAL CHECK(carbs >= 0), fat REAL CHECK(fat >= 0), fiber REAL CHECK(fiber >= 0), source TEXT NOT NULL, notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
   CREATE INDEX meals_by_date ON meal_entries(local_date, meal);`,
  `CREATE TABLE exercises (id INTEGER PRIMARY KEY, name TEXT NOT NULL, muscle_group TEXT, custom INTEGER NOT NULL DEFAULT 0 CHECK(custom IN (0,1)));
   CREATE TABLE workout_templates (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
   CREATE TABLE template_exercises (template_id INTEGER NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE, exercise_id INTEGER NOT NULL REFERENCES exercises(id), position INTEGER NOT NULL CHECK(position >= 0), PRIMARY KEY(template_id, position));`,
  `CREATE TABLE scheduled_workouts (id INTEGER PRIMARY KEY, local_date TEXT NOT NULL, template_id INTEGER REFERENCES workout_templates(id), status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','skipped','rescheduled','rest')), UNIQUE(local_date, template_id));
   CREATE TABLE workout_sessions (id INTEGER PRIMARY KEY, scheduled_id INTEGER REFERENCES scheduled_workouts(id), started_at TEXT NOT NULL, finished_at TEXT, notes TEXT);
   CREATE TABLE exercise_sets (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE, exercise_id INTEGER NOT NULL REFERENCES exercises(id), position INTEGER NOT NULL CHECK(position >= 0), weight REAL CHECK(weight >= 0), reps INTEGER CHECK(reps >= 0), rpe REAL CHECK(rpe BETWEEN 0 AND 10), warmup INTEGER NOT NULL DEFAULT 0 CHECK(warmup IN (0,1)), notes TEXT, UNIQUE(session_id, position));`,
  `CREATE TABLE weight_entries (local_date TEXT PRIMARY KEY, kilograms REAL NOT NULL CHECK(kilograms > 0), recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
   CREATE TABLE step_days (local_date TEXT PRIMARY KEY, steps INTEGER NOT NULL CHECK(steps >= 0), source TEXT NOT NULL CHECK(source IN ('health_connect','manual')), synced_at TEXT);`,
  `CREATE TABLE IF NOT EXISTS notification_preferences (kind TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)));
   CREATE INDEX IF NOT EXISTS sessions_by_start ON workout_sessions(started_at);
   CREATE INDEX IF NOT EXISTS scheduled_by_date ON scheduled_workouts(local_date);
   CREATE INDEX IF NOT EXISTS sets_by_exercise ON exercise_sets(exercise_id);`,
  `CREATE TABLE recipe_items (id INTEGER PRIMARY KEY, recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE, position INTEGER NOT NULL, food_name TEXT NOT NULL, quantity REAL NOT NULL CHECK(quantity > 0), calories REAL NOT NULL CHECK(calories >= 0), protein REAL CHECK(protein >= 0), carbs REAL CHECK(carbs >= 0), fat REAL CHECK(fat >= 0), fiber REAL CHECK(fiber >= 0), UNIQUE(recipe_id,position));
   CREATE INDEX recipe_items_by_recipe ON recipe_items(recipe_id,position);`,
  `CREATE TABLE barcode_products (barcode TEXT PRIMARY KEY, payload TEXT NOT NULL, favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)), fetched_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_scanned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
   CREATE INDEX barcode_products_recent ON barcode_products(last_scanned_at DESC);`,
  `INSERT INTO exercises(name,muscle_group,custom) SELECT 'Bench Press','Chest',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Bench Press' AND custom=0);
   INSERT INTO exercises(name,muscle_group,custom) SELECT 'Squat','Legs',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Squat' AND custom=0);
   INSERT INTO exercises(name,muscle_group,custom) SELECT 'Deadlift','Back',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Deadlift' AND custom=0);
   INSERT INTO exercises(name,muscle_group,custom) SELECT 'Overhead Press','Shoulders',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Overhead Press' AND custom=0);
   INSERT INTO exercises(name,muscle_group,custom) SELECT 'Barbell Row','Back',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Barbell Row' AND custom=0);
   INSERT INTO exercises(name,muscle_group,custom) SELECT 'Pull-Up','Back',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Pull-Up' AND custom=0);
   INSERT INTO exercises(name,muscle_group,custom) SELECT 'Lunge','Legs',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Lunge' AND custom=0);
   INSERT INTO exercises(name,muscle_group,custom) SELECT 'Biceps Curl','Arms',0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name='Biceps Curl' AND custom=0);`,
  `ALTER TABLE workout_sessions ADD COLUMN template_id INTEGER REFERENCES workout_templates(id);
   ALTER TABLE workout_sessions ADD COLUMN rest_started_at TEXT;
   ALTER TABLE workout_sessions ADD COLUMN rest_seconds INTEGER NOT NULL DEFAULT 90;
   CREATE UNIQUE INDEX one_active_workout ON workout_sessions((1)) WHERE finished_at IS NULL;
   CREATE INDEX template_exercises_order ON template_exercises(template_id,position);`,
  `ALTER TABLE scheduled_workouts ADD COLUMN rescheduled_to TEXT;
   CREATE INDEX scheduled_rescheduled_to ON scheduled_workouts(rescheduled_to);`,
  `CREATE TABLE manual_step_days (local_date TEXT PRIMARY KEY, steps INTEGER NOT NULL CHECK(steps >= 0), recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
   INSERT INTO manual_step_days(local_date,steps) SELECT local_date,steps FROM step_days WHERE source='manual';
   DELETE FROM step_days WHERE source='manual';`,
  `CREATE TABLE user_profile (
     id INTEGER PRIMARY KEY CHECK(id=1),
     name TEXT NOT NULL,
     age INTEGER NOT NULL,
     height_cm REAL NOT NULL,
     formula_sex TEXT NOT NULL CHECK(formula_sex IN ('male','female','unspecified')),
     activity_level TEXT NOT NULL CHECK(activity_level IN ('sedentary','light','moderate','very','extra')),
     objective TEXT NOT NULL CHECK(objective IN ('lose','maintain','gain')),
     weekly_change_kg REAL NOT NULL,
     starting_weight_kg REAL NOT NULL,
     target_weight_kg REAL,
     maintenance_calories INTEGER,
     calorie_target INTEGER NOT NULL,
     step_goal INTEGER NOT NULL,
     completed_at TEXT NOT NULL
   );`,
  `CREATE TABLE workout_group_logs (
     local_date TEXT NOT NULL CHECK(strftime('%w', local_date) BETWEEN '1' AND '6' AND strftime('%w', local_date) IS NOT NULL),
     muscle_group TEXT NOT NULL CHECK(muscle_group IN ('Chest','Tricep','Bicep','Back','Shoulder','Legs','Abs','Arms')),
     PRIMARY KEY(local_date, muscle_group)
   );`,
  `CREATE TABLE distance_days (
     local_date TEXT PRIMARY KEY NOT NULL,
     meters REAL NOT NULL CHECK(meters >= 0)
   );`,
];

export async function openDatabase() {
  databasePromise ??= initialize().catch((error) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

async function initialize() {
  const db = await SQLite.openDatabaseAsync('fitness.db');
  try {
    await db.execAsync('PRAGMA foreign_keys = ON');
    const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if ((version?.user_version ?? 0) > migrations.length) throw new Error('Database version is newer than this app');
    await db.execAsync('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY)');
    const applied = await db.getFirstAsync<{ version: number }>('SELECT MAX(version) AS version FROM schema_migrations');
    const start = Math.max(version?.user_version ?? 0, applied?.version ?? 0);
    for (let index = start; index < migrations.length; index += 1) {
      await db.withExclusiveTransactionAsync(async (transaction) => {
        await transaction.execAsync(migrations[index]);
        await transaction.runAsync('INSERT INTO schema_migrations(version) VALUES(?)', index + 1);
      });
    }
    await db.execAsync(`PRAGMA user_version = ${migrations.length}`);
    return db;
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}
