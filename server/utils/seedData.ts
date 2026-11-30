import bcrypt from 'bcryptjs';
import { env } from '../config/env.ts';
import { Exercise } from '../models/Exercise.ts';
import { FoodItem } from '../models/FoodItem.ts';
import { User } from '../models/User.ts';
import { WorkoutPlan } from '../models/WorkoutPlan.ts';

export const SEED_EXERCISES = [
  {
    name: 'Barbell Bench Press',
    description: 'Compound horizontal pressing movement targeting the pectorals, anterior deltoids, and triceps.',
    muscleGroup: 'Chest',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    instructions: [
      'Lie flat on a bench with eyes directly beneath the barbell and feet planted firmly on the floor.',
      'Grip the bar slightly wider than shoulder width, retract your shoulder blades, and unrack with control.',
      'Lower the bar to mid-chest with elbows tucked at roughly 45 degrees, then press upward cleanly.',
    ],
  },
  {
    name: 'Incline Dumbbell Press',
    description: 'Upper-chest focused pressing movement performed on a 30-degree incline bench.',
    muscleGroup: 'Chest',
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    instructions: [
      'Set an adjustable bench to 30 degrees and rest dumbbells on your thighs before kicking back.',
      'Press the weights straight up over your upper chest without clanging them together.',
      'Lower with a 2-second eccentric until elbows reach just below bench level.',
    ],
  },
  {
    name: 'Push-Ups',
    description: 'Classic bodyweight pushing exercise for chest, shoulders, triceps, and anterior core stability.',
    muscleGroup: 'Chest',
    equipment: 'Bodyweight',
    difficulty: 'Beginner',
    instructions: [
      'Place hands slightly wider than shoulders and brace your core and glutes into a straight plank line.',
      'Lower your chest toward the floor while keeping elbows angled roughly 45 degrees back.',
      'Push through your palms until arms lock out cleanly without sagging hips.',
    ],
  },
  {
    name: 'Pull-Ups',
    description: 'Vertical bodyweight pulling movement building lat width, upper-back density, and grip strength.',
    muscleGroup: 'Back',
    equipment: 'Pull-up Bar',
    difficulty: 'Intermediate',
    instructions: [
      'Grip the bar slightly wider than shoulder width with palms facing away.',
      'Initiate by depressing your shoulder blades and driving elbows down toward your ribs.',
      'Pull until your chin clears the bar, then lower under full control to a dead hang.',
    ],
  },
  {
    name: 'Bent-Over Barbell Row',
    description: 'Heavy horizontal pull strengthening the lats, rhomboids, traps, and spinal erectors.',
    muscleGroup: 'Back',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    instructions: [
      'Hinge at the hips to roughly a 45-degree torso angle with a flat, braced lower back.',
      'Row the barbell toward your lower sternum while keeping elbows close to the body.',
      'Pause briefly at peak contraction and lower smoothly without jerking the torso.',
    ],
  },
  {
    name: 'Lat Pulldown',
    description: 'Cable vertical pulling exercise ideal for controlled latissimus dorsi hypertrophy.',
    muscleGroup: 'Back',
    equipment: 'Cable Machine',
    difficulty: 'Beginner',
    instructions: [
      'Secure your thighs under the pad and take a wide overhand grip on the attachment.',
      'Pull the bar toward your upper chest while leaning back slightly and squeezing your lats.',
      'Allow your arms to extend fully overhead on the return without losing scapular tension.',
    ],
  },
  {
    name: 'Overhead Barbell Press',
    description: 'Standing vertical press developing shoulder strength, triceps power, and trunk stability.',
    muscleGroup: 'Shoulders',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    instructions: [
      'Rack the barbell across the front deltoids with forearms vertical and core braced.',
      'Press straight overhead while moving your head slightly back to clear the bar path.',
      'Lock out with biceps beside your ears and lower smoothly back to the collarbone.',
    ],
  },
  {
    name: 'Dumbbell Lateral Raise',
    description: 'Isolation movement targeting the medial deltoid for shoulder width and balance.',
    muscleGroup: 'Shoulders',
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    instructions: [
      'Stand tall holding dumbbells at your sides with a soft bend in the elbows.',
      'Raise your arms outward in the scapular plane until upper arms are parallel to the floor.',
      'Lower slowly for 2–3 seconds without swinging your torso.',
    ],
  },
  {
    name: 'Dumbbell Bicep Curl',
    description: 'Foundational elbow flexion exercise for biceps brachii and forearm strength.',
    muscleGroup: 'Biceps',
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    instructions: [
      'Hold dumbbells at your sides with palms facing forward and elbows pinned near your ribs.',
      'Curl the weights smoothly toward your shoulders without swinging the hips.',
      'Lower to full arm extension on each repetition.',
    ],
  },
  {
    name: 'Hammer Curl',
    description: 'Neutral-grip curl emphasizing the brachialis, brachioradialis, and outer bicep.',
    muscleGroup: 'Biceps',
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    instructions: [
      'Hold dumbbells with a neutral palms-in grip at your sides.',
      'Flex at the elbow to bring thumbs toward the front deltoids.',
      'Control the descent back to full extension.',
    ],
  },
  {
    name: 'Triceps Rope Pushdown',
    description: 'Cable isolation movement targeting all three heads of the triceps.',
    muscleGroup: 'Triceps',
    equipment: 'Cable Machine',
    difficulty: 'Beginner',
    instructions: [
      'Attach a rope to a high pulley, pin elbows tight to your sides, and hinge slightly forward.',
      'Press down and flare the rope ends apart at full elbow extension.',
      'Return slowly until forearms are just above parallel.',
    ],
  },
  {
    name: 'Overhead Dumbbell Triceps Extension',
    description: 'Long-head triceps stretch and extension movement.',
    muscleGroup: 'Triceps',
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    instructions: [
      'Hold one dumbbell overhead with both hands cupping the top plate.',
      'Lower the weight behind your head by flexing only at the elbows.',
      'Extend cleanly back overhead while keeping ribs tucked down.',
    ],
  },
  {
    name: 'Barbell Back Squat',
    description: 'Primary lower-body compound lift building quadriceps, glutes, adductors, and core.',
    muscleGroup: 'Legs',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    instructions: [
      'Position the bar across your upper traps, brace your breath, and unrack with feet shoulder-width apart.',
      'Sit hips back and down until thighs reach at least parallel while knees track over toes.',
      'Drive evenly through the mid-foot to stand back up.',
    ],
  },
  {
    name: 'Goblet Squat',
    description: 'Accessible front-loaded squat pattern ideal for beginners and home training.',
    muscleGroup: 'Legs',
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    instructions: [
      'Hold a dumbbell or kettlebell vertically against your chest with elbows tucked.',
      'Squat down between your knees while keeping your chest upright.',
      'Press through your heels to stand tall.',
    ],
  },
  {
    name: 'Romanian Deadlift',
    description: 'Hip-hinge strength lift targeting hamstrings, glutes, and posterior chain.',
    muscleGroup: 'Legs',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    instructions: [
      'Stand holding a barbell at hip height with knees softly unlocked.',
      'Push hips straight back while keeping the bar gliding close down your thighs and shins.',
      'Reverse once you feel a deep hamstring stretch, driving hips forward cleanly.',
    ],
  },
  {
    name: 'Walking Lunges',
    description: 'Unilateral lower-body movement improving leg balance, quads, and glute power.',
    muscleGroup: 'Legs',
    equipment: 'Bodyweight',
    difficulty: 'Beginner',
    instructions: [
      'Step forward with control and lower your back knee gently toward the floor.',
      'Keep your front shin vertical and torso tall.',
      'Drive off the front heel to step smoothly into the next stride.',
    ],
  },
  {
    name: 'Barbell Hip Thrust',
    description: 'Direct glute-maximus loading exercise with high peak contraction.',
    muscleGroup: 'Glutes',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    instructions: [
      'Rest your upper back on a sturdy bench with feet planted hip-width apart and bar padded over hips.',
      'Drive through your heels to lift hips until shins are vertical and torso is parallel to the floor.',
      'Pause 1 second at lockout, then lower under control.',
    ],
  },
  {
    name: 'Glute Bridge',
    description: 'Low-impact floor hip extension suitable for home workouts and activation.',
    muscleGroup: 'Glutes',
    equipment: 'Bodyweight',
    difficulty: 'Beginner',
    instructions: [
      'Lie on your back with knees bent and feet flat roughly a hand-length from your glutes.',
      'Squeeze glutes to raise hips into a straight line from shoulders to knees.',
      'Lower slowly without overarching your lower back.',
    ],
  },
  {
    name: 'Forearm Plank',
    description: 'Isometric anti-extension core exercise strengthening deep trunk stabilizers.',
    muscleGroup: 'Core',
    equipment: 'Bodyweight',
    difficulty: 'Beginner',
    instructions: [
      'Set elbows directly beneath shoulders and extend legs behind you.',
      'Tuck pelvis slightly, brace abs, and squeeze glutes.',
      'Hold steady breathing for the target duration without letting hips drop.',
    ],
  },
  {
    name: 'Hanging Knee Raise',
    description: 'Vertical core flexion exercise targeting lower abdominals and hip flexors.',
    muscleGroup: 'Core',
    equipment: 'Pull-up Bar',
    difficulty: 'Intermediate',
    instructions: [
      'Hang from a pull-up bar with shoulders actively depressed.',
      'Curl your pelvis upward to bring knees toward chest without swinging.',
      'Lower legs smoothly back to the start.',
    ],
  },
  {
    name: 'Kettlebell Swing',
    description: 'Explosive posterior-chain and conditioning movement linking hip drive and grip.',
    muscleGroup: 'Full body',
    equipment: 'Kettlebell',
    difficulty: 'Intermediate',
    instructions: [
      'Hinge hips back to hike the kettlebell between your knees.',
      'Snap hips forward powerfully so the bell floats to chest height with straight arms.',
      'Absorb the downswing by hinging late as arms reconnect with your torso.',
    ],
  },
  {
    name: 'Burpees',
    description: 'High-output bodyweight conditioning drill engaging legs, chest, and aerobic capacity.',
    muscleGroup: 'Full body',
    equipment: 'Bodyweight',
    difficulty: 'Intermediate',
    instructions: [
      'Squat down, place hands on the floor, and step or jump feet into a plank.',
      'Perform a controlled push-up or chest touch, then bring feet back under hips.',
      'Stand or jump cleanly overhead and repeat at a steady rhythm.',
    ],
  },
  {
    name: 'Zone 2 Treadmill Walk / Run',
    description: 'Aerobic base building session performed at a conversational steady pace.',
    muscleGroup: 'Cardio',
    equipment: 'Treadmill',
    difficulty: 'Beginner',
    instructions: [
      'Set an incline of 2–4% at a brisk walk or light jog pace.',
      'Maintain steady nasal-assisted breathing where you could speak in short sentences.',
      'Cool down for 3–5 minutes at an easy pace before stopping.',
    ],
  },
  {
    name: 'Stationary Cycling Intervals',
    description: 'Low-impact cardiovascular conditioning alternating moderate and brisk efforts.',
    muscleGroup: 'Cardio',
    equipment: 'Stationary Bike',
    difficulty: 'Beginner',
    instructions: [
      'Adjust seat height so your knee stays slightly bent at the bottom of the pedal stroke.',
      'Warm up 5 minutes at light resistance, then alternate 60 seconds brisk with 60 seconds easy.',
      'Finish with a 3-minute easy spin.',
    ],
  },
];

export const SEED_FOOD_ITEMS = [
  { name: 'Whole Wheat Roti (Chapati)', category: 'Grains & Breads', servingSize: '1 medium (40g)', calories: 105, protein: 3.5, carbohydrates: 21, fat: 0.9, fiber: 2.8, isVerified: true, isIndianStaple: true },
  { name: 'Steamed Basmati Rice', category: 'Grains & Breads', servingSize: '150g cooked', calories: 195, protein: 4.0, carbohydrates: 42, fat: 0.5, fiber: 0.6, isVerified: true, isIndianStaple: true },
  { name: 'Toor Dal (Cooked)', category: 'Legumes & Lentils', servingSize: '1 bowl (150g)', calories: 168, protein: 9.2, carbohydrates: 26, fat: 2.8, fiber: 5.5, isVerified: true, isIndianStaple: true },
  { name: 'Moong Dal Chilla', category: 'Breakfast', servingSize: '2 medium (140g)', calories: 230, protein: 12.5, carbohydrates: 31, fat: 5.8, fiber: 5.2, isVerified: true, isIndianStaple: true },
  { name: 'Low-Fat Paneer', category: 'Dairy & Protein', servingSize: '100g', calories: 225, protein: 20.5, carbohydrates: 3.5, fat: 14, fiber: 0, isVerified: true, isIndianStaple: true },
  { name: 'Full-Cream Paneer', category: 'Dairy & Protein', servingSize: '100g', calories: 296, protein: 18.3, carbohydrates: 3.2, fat: 22.8, fiber: 0, isVerified: true, isIndianStaple: true },
  { name: 'Toned Milk', category: 'Dairy & Protein', servingSize: '250ml cup', calories: 150, protein: 7.8, carbohydrates: 12, fat: 7.5, fiber: 0, isVerified: true, isIndianStaple: true },
  { name: 'Plain Curd (Dahi)', category: 'Dairy & Protein', servingSize: '150g bowl', calories: 95, protein: 5.3, carbohydrates: 7.2, fat: 4.8, fiber: 0, isVerified: true, isIndianStaple: true },
  { name: 'Boiled Whole Eggs', category: 'Protein', servingSize: '2 large eggs', calories: 155, protein: 12.6, carbohydrates: 1.1, fat: 10.6, fiber: 0, isVerified: true, isIndianStaple: true },
  { name: 'Egg Whites', category: 'Protein', servingSize: '4 whites (132g)', calories: 68, protein: 14.4, carbohydrates: 0.9, fat: 0.2, fiber: 0, isVerified: true, isIndianStaple: true },
  { name: 'Grilled Chicken Breast', category: 'Protein', servingSize: '150g cooked', calories: 248, protein: 46.5, carbohydrates: 0, fat: 5.4, fiber: 0, isVerified: true, isIndianStaple: true },
  { name: 'Tandoori Chicken (Skinless)', category: 'Protein', servingSize: '150g', calories: 240, protein: 38, carbohydrates: 4.5, fat: 7.5, fiber: 0.4, isVerified: true, isIndianStaple: true },
  { name: 'Poha with Peanuts', category: 'Breakfast', servingSize: '1 bowl (180g)', calories: 270, protein: 6.2, carbohydrates: 45, fat: 7.5, fiber: 2.8, isVerified: true, isIndianStaple: true },
  { name: 'Steamed Idli', category: 'Breakfast', servingSize: '2 pieces (110g)', calories: 145, protein: 4.5, carbohydrates: 29, fat: 0.8, fiber: 1.8, isVerified: true, isIndianStaple: true },
  { name: 'Plain Dosa', category: 'Breakfast', servingSize: '1 medium (100g)', calories: 168, protein: 4.0, carbohydrates: 29, fat: 3.7, fiber: 1.4, isVerified: true, isIndianStaple: true },
  { name: 'Sambar', category: 'Legumes & Lentils', servingSize: '1 bowl (180g)', calories: 125, protein: 5.4, carbohydrates: 18.5, fat: 3.0, fiber: 4.2, isVerified: true, isIndianStaple: true },
  { name: 'Mixed Sprouts Salad', category: 'Legumes & Lentils', servingSize: '1 bowl (120g)', calories: 128, protein: 9.8, carbohydrates: 20, fat: 0.9, fiber: 5.6, isVerified: true, isIndianStaple: true },
  { name: 'Rajma Curry (Home Style)', category: 'Legumes & Lentils', servingSize: '1 bowl (180g)', calories: 215, protein: 10.5, carbohydrates: 32, fat: 5.0, fiber: 7.8, isVerified: true, isIndianStaple: true },
  { name: 'Chana Masala', category: 'Legumes & Lentils', servingSize: '1 bowl (180g)', calories: 235, protein: 10.8, carbohydrates: 35, fat: 5.8, fiber: 8.1, isVerified: true, isIndianStaple: true },
  { name: 'Mixed Vegetable Sabzi', category: 'Vegetables', servingSize: '1 bowl (150g)', calories: 135, protein: 3.4, carbohydrates: 15, fat: 6.5, fiber: 4.5, isVerified: true, isIndianStaple: true },
  { name: 'Palak (Spinach) Sabzi', category: 'Vegetables', servingSize: '1 bowl (150g)', calories: 95, protein: 4.2, carbohydrates: 7.5, fat: 5.2, fiber: 3.8, isVerified: true, isIndianStaple: true },
  { name: 'Rolled Oats', category: 'Grains & Breads', servingSize: '50g dry', calories: 190, protein: 6.7, carbohydrates: 34, fat: 3.5, fiber: 5.0, isVerified: true, isIndianStaple: true },
  { name: 'Banana', category: 'Fruits', servingSize: '1 medium (118g)', calories: 105, protein: 1.3, carbohydrates: 27, fat: 0.4, fiber: 3.1, isVerified: true, isIndianStaple: true },
  { name: 'Apple', category: 'Fruits', servingSize: '1 medium (182g)', calories: 95, protein: 0.5, carbohydrates: 25, fat: 0.3, fiber: 4.4, isVerified: true, isIndianStaple: true },
  { name: 'Papaya', category: 'Fruits', servingSize: '1 bowl (150g)', calories: 65, protein: 0.7, carbohydrates: 16.2, fat: 0.4, fiber: 2.6, isVerified: true, isIndianStaple: true },
  { name: 'Almonds', category: 'Nuts & Seeds', servingSize: '15g (approx 12 almonds)', calories: 87, protein: 3.2, carbohydrates: 3.2, fat: 7.5, fiber: 1.9, isVerified: true, isIndianStaple: true },
  { name: 'Roasted Peanuts', category: 'Nuts & Seeds', servingSize: '25g', calories: 146, protein: 6.5, carbohydrates: 5.3, fat: 12.4, fiber: 2.1, isVerified: true, isIndianStaple: true },
  { name: 'Peanut Butter (Unsweetened)', category: 'Nuts & Seeds', servingSize: '1 tbsp (16g)', calories: 95, protein: 4.0, carbohydrates: 3.2, fat: 8.0, fiber: 1.3, isVerified: true, isIndianStaple: false },
  { name: 'Whey Protein Isolate', category: 'Supplements', servingSize: '1 scoop (30g)', calories: 115, protein: 25.0, carbohydrates: 1.5, fat: 0.8, fiber: 0, isVerified: true, isIndianStaple: false },
  { name: 'Greek Yogurt (Plain)', category: 'Dairy & Protein', servingSize: '150g', calories: 100, protein: 15.0, carbohydrates: 5.5, fat: 0.8, fiber: 0, isVerified: true, isIndianStaple: false },
];

export async function seedCatalogIfNeeded(): Promise<void> {
  const exerciseCount = await Exercise.countDocuments();
  if (exerciseCount === 0) {
    await Exercise.insertMany(SEED_EXERCISES);
    console.log(`[FitForge Seed] Inserted ${SEED_EXERCISES.length} baseline exercises.`);
  }

  const foodCount = await FoodItem.countDocuments();
  if (foodCount === 0) {
    await FoodItem.insertMany(SEED_FOOD_ITEMS);
    console.log(`[FitForge Seed] Inserted ${SEED_FOOD_ITEMS.length} verified food items.`);
  }

  const templateCount = await WorkoutPlan.countDocuments({ isTemplate: true });
  if (templateCount === 0) {
    const allExercises = await Exercise.find().lean();
    const byName = new Map(allExercises.map((e) => [e.name, e]));

    const pick = (name: string, targetSets: number, targetReps: number, targetWeightKg: number, restSeconds = 90) => {
      const ex = byName.get(name);
      return {
        exerciseId: ex?._id,
        exerciseName: ex?.name || name,
        muscleGroup: ex?.muscleGroup || 'Full body',
        targetSets,
        targetReps,
        targetWeightKg,
        restSeconds,
        notes: '',
      };
    };

    const templates = [
      {
        name: 'Push / Pull / Legs — Push Day',
        description: 'Classic hypertrophy and strength push split targeting chest, shoulders, and triceps.',
        splitType: 'Push/Pull/Legs',
        isTemplate: true,
        templateKey: 'ppl',
        workoutLocation: 'Gym',
        estimatedDurationMin: 55,
        scheduledDays: ['Monday', 'Thursday'],
        exercises: [
          pick('Barbell Bench Press', 4, 8, 50, 120),
          pick('Incline Dumbbell Press', 3, 10, 16, 90),
          pick('Overhead Barbell Press', 3, 8, 35, 120),
          pick('Dumbbell Lateral Raise', 3, 14, 7.5, 60),
          pick('Triceps Rope Pushdown', 3, 12, 20, 60),
        ],
      },
      {
        name: 'Upper / Lower Split — Upper Strength',
        description: 'Balanced upper-body strength and hypertrophy blueprint for 4-day training weeks.',
        splitType: 'Upper/Lower',
        isTemplate: true,
        templateKey: 'upper_lower',
        workoutLocation: 'Gym',
        estimatedDurationMin: 55,
        scheduledDays: ['Monday', 'Thursday'],
        exercises: [
          pick('Barbell Bench Press', 3, 8, 50, 120),
          pick('Bent-Over Barbell Row', 3, 8, 50, 120),
          pick('Overhead Barbell Press', 3, 10, 32.5, 90),
          pick('Lat Pulldown', 3, 12, 40, 90),
          pick('Dumbbell Bicep Curl', 2, 12, 10, 60),
          pick('Overhead Dumbbell Triceps Extension', 2, 12, 14, 60),
        ],
      },
      {
        name: 'Full Body Performance',
        description: 'Three-day full-body compound plan ideal for balanced strength and conditioning.',
        splitType: 'Full Body',
        isTemplate: true,
        templateKey: 'full_body',
        workoutLocation: 'Gym',
        estimatedDurationMin: 50,
        scheduledDays: ['Monday', 'Wednesday', 'Friday'],
        exercises: [
          pick('Barbell Back Squat', 3, 8, 60, 120),
          pick('Barbell Bench Press', 3, 8, 45, 120),
          pick('Lat Pulldown', 3, 10, 40, 90),
          pick('Romanian Deadlift', 3, 10, 50, 90),
          pick('Forearm Plank', 3, 45, 0, 60),
        ],
      },
      {
        name: 'Beginner Foundation Plan',
        description: 'Accessible full-body progression focused on clean movement mechanics and consistency.',
        splitType: 'Beginner',
        isTemplate: true,
        templateKey: 'beginner',
        workoutLocation: 'Gym',
        estimatedDurationMin: 40,
        scheduledDays: ['Tuesday', 'Thursday', 'Saturday'],
        exercises: [
          pick('Goblet Squat', 3, 12, 12, 90),
          pick('Push-Ups', 3, 10, 0, 75),
          pick('Lat Pulldown', 3, 12, 30, 75),
          pick('Dumbbell Lateral Raise', 2, 12, 5, 60),
          pick('Glute Bridge', 3, 15, 0, 60),
          pick('Forearm Plank', 3, 30, 0, 60),
        ],
      },
      {
        name: 'Home No-Equipment Strength & Cardio',
        description: 'Zero-equipment home circuit combining controlled strength sets with aerobic conditioning.',
        splitType: 'Home Workout',
        isTemplate: true,
        templateKey: 'home',
        workoutLocation: 'Home',
        estimatedDurationMin: 35,
        scheduledDays: ['Monday', 'Wednesday', 'Friday'],
        exercises: [
          pick('Push-Ups', 4, 12, 0, 60),
          pick('Walking Lunges', 3, 16, 0, 60),
          pick('Glute Bridge', 3, 15, 0, 60),
          pick('Burpees', 3, 10, 0, 75),
          pick('Forearm Plank', 3, 40, 0, 45),
        ],
      },
    ];

    await WorkoutPlan.insertMany(templates);
    console.log(`[FitForge Seed] Inserted ${templates.length} customizable workout templates.`);
  }
}

export async function ensureEnvAdminIfConfigured(): Promise<void> {
  if (!env.adminEmail || !env.adminPassword) return;
  if (env.adminPassword.length < 8) {
    console.warn('[FitForge Admin] ADMIN_PASSWORD must be at least 8 characters. Skipping startup admin sync.');
    return;
  }

  const existing = await User.findOne({ email: env.adminEmail });
  if (!existing) {
    const passwordHash = await bcrypt.hash(env.adminPassword, 12);
    await User.create({
      fullName: env.adminName || 'FitForge Admin',
      email: env.adminEmail,
      passwordHash,
      dateOfBirth: new Date('1990-01-01'),
      role: 'admin',
      status: 'active',
      termsAccepted: true,
      onboardingCompleted: true,
    });
    console.log(`[FitForge Admin] Initial admin account created for ${env.adminEmail}`);
  } else if (existing.role !== 'admin') {
    existing.role = 'admin';
    await existing.save();
    console.log(`[FitForge Admin] Promoted ${env.adminEmail} to admin role.`);
  }
}
