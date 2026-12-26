/* ============================================================================
   FITNESS GAME QUESTION BANK & KNOWLEDGE LIBRARY
   All content is evidence-based, beginner-friendly, and free of bro-science.
   You can easily add, remove, or edit items to match your coaching style.
   ============================================================================ */

const PT_DEFAULT_CONFIG = {
  brandName: "FIT GAME BY ALSH",
  trainerName: "PT Alish",
  igHandle: "@ptalsh.dk",
  websiteUrl: "https://ptalsh.dk",
  gameUrl: "https://ptalsh.dk/game/", // the link players share,
  ctaLabel: "Free first session",
  ctaUrl: "https://wa.me/4571611301?text=Hi%20Alish!%20I%20played%20your%20fitness%20game%20and%20would%20like%20to%20try%20the%20free%20first%20session.",
  accentColor: "#f4f4f2", // PT Alish black and white
  tagline: "Think you know fitness? Prove it.",
  showBrandEditor: false, // hides the gear icon for players
  questionsPerRound: 10,
  secondsPerQuestion: 20,
};

const CATEGORIES = {
  myths: { label: "Myths", color: "#ff6b6b", icon: "⚡" },
  fatloss: { label: "Fat Loss", color: "#fb923c", icon: "🔥" },
  training: { label: "Training", color: "#c6f135", icon: "🏋️" },
  nutrition: { label: "Nutrition", color: "#38bdf8", icon: "🥗" },
  recovery: { label: "Recovery", color: "#a78bfa", icon: "😴" },
  supplements: { label: "Supplements", color: "#34d399", icon: "🧪" },
};

/* ----------------------------------------------------------------------------
   MODE 1: MYTH vs FACT (answer: true = FACT, false = MYTH)
   ---------------------------------------------------------------------------- */
const MYTH_FACT_ITEMS = [
  {
    id: "mf-01",
    category: "fatloss",
    statement: "You can burn belly fat directly by doing hundreds of crunches every day.",
    answer: false,
    verdict: "MYTH — No Spot Reduction",
    stat: "0% targeted fat loss",
    explanation: "Your body loses fat systemically based on genetics, hormones, and total energy balance—not from the muscle working underneath. Crunches strengthen and build your abs, which makes them more visible *after* overall body fat drops.",
    action: "Train core 2–3×/week with progressive resistance, and create a modest calorie deficit for overall fat loss."
  },
  {
    id: "mf-02",
    category: "training",
    statement: "Lifting heavy weights will make most women accidentally look bulky.",
    answer: false,
    verdict: "MYTH — Building Size Is Hard",
    stat: "~15× less testosterone",
    explanation: "Gaining large amounts of muscle takes years of dedicated hypertrophy training, high calories, and recovery. Women typically have far lower testosterone than men, so strength training creates strong, defined, athletic curves—not sudden bulk.",
    action: "Lift challenging weights (6–15 reps, 1–3 reps shy of failure) to boost bone density, strength, and body composition."
  },
  {
    id: "mf-03",
    category: "recovery",
    statement: "If you're not sore the next day, your workout wasn't effective.",
    answer: false,
    verdict: "MYTH — Soreness ≠ Progress",
    stat: "DOMS peaks at 24–72h",
    explanation: "Delayed onset muscle soreness (DOMS) mostly signals *novel* stimulus or heavy eccentric stress—not muscle growth. As you adapt to a program, soreness decreases even while you get stronger and build more muscle.",
    action: "Judge a workout by progressive overload (more reps, weight, or better control over time), not how hard it is to sit down."
  },
  {
    id: "mf-04",
    category: "nutrition",
    statement: "Eating carbohydrates after 7 PM automatically turns into body fat.",
    answer: false,
    verdict: "MYTH — Total Intake Rules",
    stat: "24-hour energy balance",
    explanation: "Your body doesn't have a fat-storing clock at 7 PM. Fat gain happens when you consistently eat more total calories than you burn over days and weeks. Evening carbs can even support recovery and sleep quality for some lifters.",
    action: "Time carbs around workouts or whenever they help you hit your daily calorie/protein targets and sleep well."
  },
  {
    id: "mf-05",
    category: "supplements",
    statement: "Creatine monohydrate is safe for healthy adults and helps build strength.",
    answer: true,
    verdict: "FACT — Gold-Standard Supp",
    stat: "3–5 g daily",
    explanation: "Creatine is one of the most heavily researched sports supplements on earth. It helps regenerate quick energy (ATP) in muscles, supporting more reps, strength, and cognitive benefits—with no kidney harm in healthy individuals.",
    action: "Take 3–5 g of plain creatine monohydrate daily (no loading phase needed) and stay well hydrated."
  },
  {
    id: "mf-06",
    category: "fatloss",
    statement: "Sweating more during a workout means you burned significantly more fat.",
    answer: false,
    verdict: "MYTH — Sweat Is Cooling",
    stat: "Water weight ≠ fat",
    explanation: "Sweating regulates body temperature—it doesn't measure fat burned. A hot yoga room or waist trainer drops scale weight temporarily through fluid loss, which returns as soon as you rehydrate.",
    action: "Track weekly average bodyweight, waist measurements, and training performance rather than post-sweat scale dips."
  },
  {
    id: "mf-07",
    category: "training",
    statement: "Muscle tissue can magically turn into fat if you stop working out.",
    answer: false,
    verdict: "MYTH — Separate Tissues",
    stat: "Muscle ≠ Adipose",
    explanation: "Muscle and fat are completely different cell types—one can never transform into the other. When you stop training, muscle can shrink (atrophy), and if your calories stay high while moving less, you may gain fat at the same time.",
    action: "If taking a break, keep protein high (~1.6 g/kg) and do even 1–2 short full-body sessions weekly to retain most muscle."
  },
  {
    id: "mf-08",
    category: "training",
    statement: "Long static stretches (holding 60s) right before heavy lifting can reduce peak power.",
    answer: true,
    verdict: "FACT — Warm Up Dynamically",
    stat: "Save long holds for after",
    explanation: "Extended static stretching right before maximal strength or sprint work temporarily lowers neural drive and muscle stiffness needed for force production. Dynamic movements raise blood flow and prepare joints much better.",
    action: "Use 5–8 minutes of dynamic mobility + light ramp-up sets before lifting; save long static stretches for post-workout."
  },
  {
    id: "mf-09",
    category: "fatloss",
    statement: "Daily walking (NEAT) often burns more calories over a week than formal gym sessions.",
    answer: true,
    verdict: "FACT — Steps Are Secret Gold",
    stat: "~15–30% of daily burn",
    explanation: "Non-Exercise Activity Thermogenesis (walking, fidgeting, stairs, standing) runs for 16 hours a day, whereas lifting lasts ~1 hour. Bumping from 3,000 to 8,000–10,000 steps can meaningfully raise daily energy burn without spiking hunger.",
    action: "Aim for a realistic step floor (+2,000 above your current average) before adding exhausting extra HIIT."
  },
  {
    id: "mf-10",
    category: "nutrition",
    statement: "If you don't drink a protein shake within 30 minutes of lifting, you lose your gains.",
    answer: false,
    verdict: "MYTH — Wide Anabolic Window",
    stat: "4–6h meal spacing",
    explanation: "The '30-minute anabolic window' is far wider than gym lore claims—more like 4–6 hours around your workout. Total daily protein matters far more than sprinting to your shaker bottle before leaving the gym floor.",
    action: "Hit your daily protein target spread across 3–5 balanced meals, getting a solid serving within a few hours of training."
  },
  {
    id: "mf-11",
    category: "training",
    statement: "To build muscle effectively, you only need to lift in the exact 8–12 rep range.",
    answer: false,
    verdict: "MYTH — Reps 5–30 All Work",
    stat: "Proximity to failure wins",
    explanation: "Research shows hypertrophy occurs across roughly 5 to 30 reps per set—*as long as* sets are taken close to muscular failure (typically 0–3 reps in reserve). Heavy 5–8 reps build great strength too, while higher reps can be easier on joints.",
    action: "Use 6–10 reps on big compounds for strength/efficiency, and 10–20 reps on isolations for a clean stimulus."
  },
  {
    id: "mf-12",
    category: "recovery",
    statement: "Sleeping only 5 hours a night while dieting causes a higher share of weight lost to come from muscle.",
    answer: true,
    verdict: "FACT — Protect Your Sleep",
    stat: "7–9 hrs optimal",
    explanation: "Classic clinical trials show sleep-restricted dieters lose significantly more lean mass and less body fat on the exact same calories—while also feeling hungrier due to shifted ghrelin and leptin hormones.",
    action: "Treat 7–9 hours of sleep as part of your training program, not an optional luxury."
  },
  {
    id: "mf-13",
    category: "fatloss",
    statement: "Fasted morning cardio burns dramatically more body fat over 24 hours than fed cardio.",
    answer: false,
    verdict: "MYTH — Equal Net Fat Loss",
    stat: "24h deficit > fuel timing",
    explanation: "While fasted cardio burns slightly more fat *during* the session, your body simply compensates by burning more carbs later in the day. Meta-analyses show identical fat loss over weeks when total calories and protein are matched.",
    action: "Do cardio fed or fasted based purely on which gives you better energy and consistency."
  },
  {
    id: "mf-14",
    category: "nutrition",
    statement: "Your body can only use 20–30 g of protein from a single meal and wastes the rest.",
    answer: false,
    verdict: "MYTH — You Absorb Nearly All",
    stat: "Slower digestion, not wasted",
    explanation: "Your gut slows digestion to absorb virtually all protein from larger meals. While spreading protein across 3–5 feedings is convenient and effective, a 50–60 g protein dinner still contributes strongly to daily repair and muscle retention.",
    action: "Focus on total daily protein first (~1.6–2.2 g/kg bodyweight for active lifters), then distribute evenly if practical."
  },
  {
    id: "mf-15",
    category: "training",
    statement: "Allowing your knees to travel slightly past your toes during a squat is always dangerous.",
    answer: false,
    verdict: "MYTH — Depends on Mobility",
    stat: "Natural squat mechanics",
    explanation: "For healthy knees, forward knee travel lets you hit full depth comfortably and strongly loads the quads. Restricting it excessively can actually shift torque unfairly onto the lower back.",
    action: "Focus on heels staying planted, knees tracking over toes, braced core, and pain-free depth."
  },
  {
    id: "mf-16",
    category: "supplements",
    statement: "Fat-burner pills meaningfully replace a calorie deficit for lasting weight loss.",
    answer: false,
    verdict: "MYTH — Tiny Effect Size",
    stat: "~20–50 kcal/day max",
    explanation: "Most over-the-counter 'fat burners' are mainly high-dose caffeine and pepper extract. At best they bump daily burn by a few dozen calories—less than half an apple—while risking jitters and poor sleep.",
    action: "Save your money. Spend on quality whole foods, enough protein, a great program, and creatine if desired."
  },
  {
    id: "mf-17",
    category: "training",
    statement: "Progressive overload only means adding more weight to the bar every single week.",
    answer: false,
    verdict: "MYTH — Multiple Ways to Progress",
    stat: "Reps, tempo, ROM, load",
    explanation: "You can progress by adding a rep with the same weight, slowing the lowering phase, improving range of motion, doing cleaner form, or resting slightly less—not just slapping heavier plates on every session.",
    action: "Try 'double progression': stay at a weight until you hit the top of your rep range cleanly, then bump weight up."
  },
  {
    id: "mf-18",
    category: "nutrition",
    statement: "Eating a 'clean' diet guarantees fat loss even without paying attention to portion sizes.",
    answer: false,
    verdict: "MYTH — Energy Still Counts",
    stat: "Calorie density matters",
    explanation: "Nutrient-dense foods (avocado, nuts, olive oil, granola, oats) are great for health—and surprisingly easy to overeat. You can gain weight on whole foods just as you can lose weight with occasional treats inside a deficit.",
    action: "Build 80% of meals from minimally processed, high-protein, high-fiber foods and stay mindful of liquid & oil calories."
  },
  {
    id: "mf-19",
    category: "recovery",
    statement: "Ice baths taken immediately after every lifting session can slightly blunt muscle growth.",
    answer: true,
    verdict: "FACT — Timing Matters",
    stat: "Wait 4–6h if hypertrophy goal",
    explanation: "Cold water immersion lowers acute inflammation and blood flow signals involved in muscle remodeling. Great for tournament recovery between events, less ideal right after a hypertrophy session.",
    action: "Use cold plunges on rest days or hours after lifting if maximizing muscle size is your main goal."
  },
  {
    id: "mf-20",
    category: "myths",
    statement: "You must 'shock' your muscles with totally random exercises every single workout to grow.",
    answer: false,
    verdict: "MYTH — Consistency Wins",
    stat: "Keep core lifts 6–12 wks",
    explanation: "Constantly switching exercises prevents you from mastering technique and actually measuring progressive overload. Novelty causes soreness, not superior long-term hypertrophy.",
    action: "Anchor your program with staple movements for 6–12 weeks, log your numbers, and rotate only when stalled or bored."
  },
  {
    id: "mf-21",
    category: "fatloss",
    statement: "A pound of muscle weighs more than a pound of fat.",
    answer: false,
    verdict: "MYTH — Classic Trick!",
    stat: "Same weight, smaller volume",
    explanation: "A pound is a pound! Muscle is simply *denser* than fat (taking up roughly 15–20% less space), which is why two people at the exact same weight can look completely different.",
    action: "Use progress photos, how clothes fit, and gym strength alongside the scale."
  },
  {
    id: "mf-22",
    category: "recovery",
    statement: "Muscles grow while you rest and recover—not while you're actually lifting the weights.",
    answer: true,
    verdict: "FACT — Training Is the Signal",
    stat: "24–48h repair cycle",
    explanation: "Strength training creates mechanical tension and a biological signal to adapt. Actual tissue repair and growth happen afterward when fueled with protein, calories, and sleep.",
    action: "Train hard, leave ego at the door, and schedule 1–3 true rest days each week."
  },
];

/* ----------------------------------------------------------------------------
   MODE 2: MACRO & CALORIE CLASH (head-to-head food comparisons)
   metric: "protein" | "calories" | "fiber"
   winner: 0 (left) or 1 (right)
   ---------------------------------------------------------------------------- */
const MACRO_CLASH_ITEMS = [
  {
    id: "mc-01",
    category: "nutrition",
    prompt: "Which has MORE protein?",
    metric: "protein",
    unit: "g protein",
    winner: 0,
    options: [
      { name: "Greek Yogurt (0%)", serving: "200g bowl", emoji: "🥣", value: 20, kcal: 118 },
      { name: "Regular Whole Eggs", serving: "2 large eggs", emoji: "🥚", value: 12, kcal: 143 }
    ],
    explanation: "Strained 0% Greek yogurt is a protein powerhouse—packing ~20 g protein for only ~118 calories! Eggs are super nutritious too, just with more calories from yolk fats.",
    action: "Pair 2 eggs + extra egg whites, or keep 0% Greek yogurt stocked for quick 20–30 g protein snacks."
  },
  {
    id: "mc-02",
    category: "fatloss",
    prompt: "Which has FEWER calories?",
    metric: "calories",
    unit: "kcal",
    winner: 1,
    lowerWins: true,
    options: [
      { name: "Granola + Honey", serving: "100g bowl", emoji: "🍯", value: 470, kcal: 470 },
      { name: "Air-Popped Popcorn", serving: "100g huge bowl", emoji: "🍿", value: 387, kcal: 387 }
    ],
    explanation: "Even better: 100g of popcorn is a *massive* bowl (about 12 cups!), whereas 100g of granola is only about one cup. Volume matters massively for hunger on a fat loss phase.",
    action: "Pick high-volume snacks (berries, popcorn, veggies, potatoes) when you want a big bowl for fewer calories."
  },
  {
    id: "mc-03",
    category: "nutrition",
    prompt: "Which has MORE protein?",
    metric: "protein",
    unit: "g protein",
    winner: 1,
    options: [
      { name: "Almond Butter", serving: "2 tbsp (32g)", emoji: "🥜", value: 7, kcal: 196 },
      { name: "Cottage Cheese (Low Fat)", serving: "150g cup", emoji: "🧀", value: 17, kcal: 125 }
    ],
    explanation: "Peanut and almond butter are awesome healthy *fat* sources—not primary protein sources. Getting 17 g of protein from almond butter would cost nearly 500 calories!",
    action: "Classify nut butters as fats when building meals, and lean on cottage cheese, fish, poultry, tofu, or whey for protein."
  },
  {
    id: "mc-04",
    category: "fatloss",
    prompt: "Which has MORE calories?",
    metric: "calories",
    unit: "kcal",
    winner: 0,
    options: [
      { name: "Olive Oil", serving: "2 tbsp (30ml)", emoji: "🫒", value: 239, kcal: 239 },
      { name: "Boiled Potato", serving: "250g medium-large", emoji: "🥔", value: 218, kcal: 218 }
    ],
    explanation: "Two quick pours of olive oil into a pan pack more calories than a generous 250g boiled potato! Potatoes are actually ranked the #1 most satiating food per calorie.",
    action: "Measure cooking oils with a teaspoon or quick spray when you're dialing in a calorie deficit."
  },
  {
    id: "mc-05",
    category: "nutrition",
    prompt: "Which has MORE protein?",
    metric: "protein",
    unit: "g protein",
    winner: 0,
    options: [
      { name: "Edamame Beans", serving: "150g shelled", emoji: "🫛", value: 18, kcal: 180 },
      { name: "Quinoa (Cooked)", serving: "150g cooked", emoji: "🍚", value: 6, kcal: 180 }
    ],
    explanation: "Both are 180 calories—yet edamame delivers **3× more protein** (plus great fiber). Quinoa is a nutritious carb/grain with moderate bonus protein, not a main protein anchor.",
    action: "Plant-based lifters: prioritize tofu, tempeh, seitan, edamame, and lentil pasta to hit daily protein easily."
  },
  {
    id: "mc-06",
    category: "nutrition",
    prompt: "Which has MORE protein per serving?",
    metric: "protein",
    unit: "g protein",
    winner: 1,
    options: [
      { name: "Avocado", serving: "1 whole medium", emoji: "🥑", value: 3, kcal: 240 },
      { name: "Canned Tuna (in water)", serving: "100g drained", emoji: "🐟", value: 24, kcal: 110 }
    ],
    explanation: "Tuna gives **8× the protein for less than half the calories**. Combine them—smashed avocado + tuna on toast—and you get healthy fats, carbs, and ~28 g protein in 3 minutes!",
    action: "Think in 'anchors': pick 1 lean protein first, then add smart carbs and fats around it."
  },
  {
    id: "mc-07",
    category: "fatloss",
    prompt: "Which has MORE calories?",
    metric: "calories",
    unit: "kcal",
    winner: 0,
    options: [
      { name: "Iced Caramel Latte (L)", serving: "16 oz / 470ml", emoji: "🧋", value: 250, kcal: 250 },
      { name: "Banana", serving: "1 medium (118g)", emoji: "🍌", value: 105, kcal: 105 }
    ],
    explanation: "Liquid calories barely trigger fullness signals, so a daily sweet coffee can quietly add 1,750+ kcal/week (~0.5 lb of fat/week worth of energy!).",
    action: "Swap to iced americano + splash of milk + sugar-free syrup or light cream to save ~180–220 kcal per cup."
  },
  {
    id: "mc-08",
    category: "nutrition",
    prompt: "Which has MORE fiber?",
    metric: "fiber",
    unit: "g fiber",
    winner: 0,
    options: [
      { name: "Raspberries", serving: "1 cup (125g)", emoji: "🫐", value: 8, kcal: 64 },
      { name: "Whole-Wheat Bread", serving: "2 standard slices", emoji: "🍞", value: 4, kcal: 160 }
    ],
    explanation: "Berries are stealth fiber champions—double the fiber for less than half the calories! Fiber keeps digestion smooth, supports gut health, and crushes afternoon cravings.",
    action: "Aim for ~14 g of fiber per 1,000 kcal eaten (roughly 25–38 g/day for most adults)."
  },
  {
    id: "mc-09",
    category: "nutrition",
    prompt: "Which has MORE protein?",
    metric: "protein",
    unit: "g protein",
    winner: 0,
    options: [
      { name: "Chicken Breast (cooked)", serving: "120g", emoji: "🍗", value: 37, kcal: 198 },
      { name: "Salmon Fillet (cooked)", serving: "120g", emoji: "🍣", value: 26, kcal: 247 }
    ],
    explanation: "Chicken breast wins pure lean protein per calorie. Salmon has slightly less protein and more calories—but packs crucial **omega-3 fats** that support heart, joint, and brain health!",
    action: "Rotate lean proteins (chicken, turkey, white fish) with fatty fish (salmon, sardines) 2×/week."
  },
  {
    id: "mc-10",
    category: "fatloss",
    prompt: "Which has FEWER calories?",
    metric: "calories",
    unit: "kcal",
    winner: 1,
    lowerWins: true,
    options: [
      { name: "Mixed Nuts", serving: "1 big handful (50g)", emoji: "🌰", value: 300, kcal: 300 },
      { name: "Strawberries", serving: "500g HUGE box", emoji: "🍓", value: 160, kcal: 160 }
    ],
    explanation: "Nuts are genuinely healthy—AND energy-dense (600 kcal/100g). Half a kilo of strawberries has nearly half the calories of one generous handful of mixed nuts.",
    action: "Pre-portion nuts into a small 25–30g serving instead of snacking straight from the bag."
  },
  {
    id: "mc-11",
    category: "nutrition",
    prompt: "Which has MORE protein?",
    metric: "protein",
    unit: "g protein",
    winner: 1,
    options: [
      { name: "Chia Seeds", serving: "2 tbsp (28g)", emoji: "🥄", value: 5, kcal: 138 },
      { name: "Whey Protein Scoop", serving: "1 scoop (30g)", emoji: "🥤", value: 24, kcal: 120 }
    ],
    explanation: "Chia seeds bring amazing fiber (10g!) and omega-3s, but only modest protein. Whey isolate/concentrate delivers nearly 5× the protein for *fewer* calories.",
    action: "Use both together! Stir a scoop of protein into yogurt with chia seeds and berries for a balanced power bowl."
  },
  {
    id: "mc-12",
    category: "nutrition",
    prompt: "Which has MORE protein?",
    metric: "protein",
    unit: "g protein",
    winner: 0,
    options: [
      { name: "Skyr (Icelandic Yogurt)", serving: "170g pot", emoji: "🥛", value: 19, kcal: 110 },
      { name: "Hummus", serving: "4 tbsp (60g)", emoji: "🫙", value: 5, kcal: 160 }
    ],
    explanation: "Skyr is technically a mild strained cheese-style yogurt—giving a massive ~19 g protein for ~110 kcal! Hummus is delicious and wholesome, mostly carbs/fats from chickpeas + tahini.",
    action: "Quick hack: swap half the mayo or hummus in dips with Skyr or 0% Greek yogurt for extra protein & creaminess."
  },
];

/* ----------------------------------------------------------------------------
   MODE 3: FORM, MUSCLE & SCIENCE IQ (4-option multiple choice)
   ---------------------------------------------------------------------------- */
const SCIENCE_IQ_ITEMS = [
  {
    id: "sq-01",
    category: "nutrition",
    question: "What daily protein range does modern sports science recommend for most people lifting weights to build or keep muscle?",
    options: [
      "0.6–0.8 g per kg bodyweight",
      "1.6–2.2 g per kg bodyweight",
      "3.5–4.0 g per kg bodyweight",
      "Protein only matters on rest days"
    ],
    correct: 1,
    stat: "≈ 0.7–1.0 g / lb",
    explanation: "Meta-analyses show muscle-building benefits plateau around **1.6–2.2 g/kg/day** (about 0.7–1.0 g per pound). Going far higher rarely builds extra muscle—it just crowds out carbs and fats.",
    action: "Example: a 70 kg lifter hits the sweet spot at ~112–154 g of protein per day."
  },
  {
    id: "sq-02",
    category: "training",
    question: "In strength training, what does **RIR 2** (Reps In Reserve) mean?",
    options: [
      "Rest for 2 minutes between sets",
      "Do 2 extra drop sets at the end",
      "Stop the set when you could still do ~2 clean reps",
      "Lift 2% heavier than last week"
    ],
    correct: 2,
    stat: "RIR 1–3 = sweet spot",
    explanation: "RIR measures how close a set is to failure. Stopping with 1–3 good reps left gives nearly identical muscle growth to full failure, with far less joint fatigue and better recovery.",
    action: "Take big compounds (squats, deadlifts) to ~RIR 1–3, and save true RIR 0 for safe cables/machines."
  },
  {
    id: "sq-03",
    category: "training",
    question: "Which movement is the PRIMARY pattern of a Romanian Deadlift (RDL)?",
    options: [
      "Deep knee bend (quad dominant)",
      "Hip hinge (hamstrings & glutes)",
      "Overhead press (shoulders)",
      "Spinal rounding (lower back)"
    ],
    correct: 1,
    stat: "Push hips BACK",
    explanation: "An RDL is a pure **hip hinge**: soft knees stay mostly fixed, spine stays neutral, and you push your hips straight back until you feel a strong stretch in the hamstrings.",
    action: "Keep the bar/dumbbells brushing your thighs and think 'close a car door with your glutes'."
  },
  {
    id: "sq-04",
    category: "fatloss",
    question: "What is generally the smartest, most sustainable rate of fat loss for keeping muscle and energy?",
    options: [
      "0.5% to 1% of bodyweight per week",
      "3% to 5% of bodyweight per week",
      "Exactly 5 kg every 10 days",
      "Zero carbs until goal weight"
    ],
    correct: 0,
    stat: "~300–500 kcal deficit",
    explanation: "Losing **0.5–1% of bodyweight weekly** preserves lean muscle, keeps gym strength solid, and reduces rebound bingeing compared to aggressive crash diets.",
    action: "Example: at 80 kg, aim for ~0.4–0.8 kg per week averaged across 2–4 weeks."
  },
  {
    id: "sq-05",
    category: "training",
    question: "Which rest time works best for most lifters between hard sets on compound lifts (like squats or bench)?",
    options: [
      "20 seconds to 'keep the burn'",
      "45 seconds maximum",
      "2 to 3 minutes (or until breathing recovers)",
      "Always rest 10 minutes"
    ],
    correct: 2,
    stat: "2–3 min = more volume",
    explanation: "Studies show resting 2–3 minutes lets your muscles and nervous system recover enough to lift heavier for more total reps—driving **more hypertrophy** than rushing 45-second breaks.",
    action: "Rest 2–3+ min on heavy compounds, and 60–90s on smaller isolations like curls or lateral raises."
  },
  {
    id: "sq-06",
    category: "training",
    question: "Roughly how many hard working sets per muscle group per WEEK maximizes growth for most lifters?",
    options: [
      "2 sets per week",
      "10–20 sets per week",
      "50+ sets per week",
      "Sets don't matter at all"
    ],
    correct: 1,
    stat: "Split across 2+ days",
    explanation: "10–20 hard sets per muscle per week covers the productive zone for most intermediates—beginners grow brilliantly on as few as 6–10 sets!",
    action: "Start on the lower end (~8–12 sets), nail intensity and form, and add sets only if recovery is great."
  },
  {
    id: "sq-07",
    category: "recovery",
    question: "What does a **deload week** accomplish?",
    options: [
      "Makes you lose all your strength",
      "Clears accumulated fatigue while keeping skill & muscle",
      "Replaces the need to ever sleep",
      "Burns double the fat in 7 days"
    ],
    correct: 1,
    stat: "Every 4–8+ weeks",
    explanation: "By cutting volume (sets) roughly in half or dropping load slightly for one week, joints and your nervous system recover—so you come back stronger instead of hitting plateaus or injuries.",
    action: "Take a deload when sleep, joint aches, motivation, and lifts all dip for 1–2 weeks in a row."
  },
  {
    id: "sq-08",
    category: "nutrition",
    question: "Which macronutrient has the HIGHEST Thermic Effect of Food (calories burned just digesting it)?",
    options: [
      "Dietary Fat (~0–3%)",
      "Carbohydrates (~5–10%)",
      "Protein (~20–30%)",
      "All macros burn the exact same"
    ],
    correct: 2,
    stat: "20–30% TEF for protein",
    explanation: "Your body spends roughly **20–30% of protein's calories** digesting and processing it—plus protein keeps you fuller longer than carbs or fat!",
    action: "High protein is the ultimate fat-loss hack: higher fullness, protected muscle, and higher digestion cost."
  },
  {
    id: "sq-09",
    category: "training",
    question: "Which cue BEST protects your lower back during heavy squats and deadlifts?",
    options: [
      "Suck your belly button all the way in",
      "Hold breath at the top only with loose abs",
      "360° brace: inhale into diaphragm & tighten core all around",
      "Look straight up at the ceiling"
    ],
    correct: 2,
    stat: "Intra-abdominal pressure",
    explanation: "A 360° brace (like preparing to take a light punch all around your midsection—front, sides, and back) creates fluid pressure that stabilizes your spine safely under load.",
    action: "Practice 'breathe wide into your belt/ribs, lock ribs over pelvis, then lift' before every rep."
  },
  {
    id: "sq-10",
    category: "fatloss",
    question: "Which factor makes up the LARGEST share of your total daily calorie burn (TDEE)?",
    options: [
      "Your 45-minute gym workout",
      "Basal Metabolic Rate (BMR) — keeping you alive",
      "Thermic effect of food",
      "Drinking ice-cold water"
    ],
    correct: 1,
    stat: "~60–70% of TDEE",
    explanation: "Your BMR (organs, brain, breathing, temperature) accounts for ~60–70% of daily burn! Formal exercise is typically only ~5–15%, which is why nutrition is the steering wheel of fat loss.",
    action: "Train to build/shape muscle and fitness; eat to steer weight up, down, or steady."
  },
  {
    id: "sq-11",
    category: "training",
    question: "During a **bent-over dumbbell row** focused on the lats, where should you pull your elbows?",
    options: [
      "Straight out to the sides near ear height",
      "Back and slightly tucked toward your hips",
      "Straight down toward the floor",
      "Up by shrugging your shoulders toward ears"
    ],
    correct: 1,
    stat: "Sweep toward the hip",
    explanation: "Driving the elbow back in a gentle arc toward your hip pocket lines up directly with the lat fibers. Flaring elbows wide shifts more work onto the upper back and rear delts.",
    action: "Think 'drive your elbow to your back pocket' and control a 2-second stretch at the bottom."
  },
  {
    id: "sq-12",
    category: "nutrition",
    question: "When weighing yourself during fat loss, why can the scale jump +1–2 kg overnight even when you nailed your diet?",
    options: [
      "You instantly gained 2 kg of pure fat",
      "Water retention from salt, carbs, soreness, hormones, or gut content",
      "Your metabolism permanently broke",
      "You slept too long"
    ],
    correct: 1,
    stat: "1g carb stores ~3–4g water",
    explanation: "Gaining 1 kg of pure fat requires roughly a **7,700 kcal surplus**. Sudden overnight spikes are almost always harmless water, sodium, glycogen, digestion, or cycle shifts.",
    action: "Track a 7-day rolling average—never let a single Tuesday weigh-in ruin your motivation!"
  },
];

/* ----------------------------------------------------------------------------
   RANK TIERS (based on score percentage in a round)
   ---------------------------------------------------------------------------- */
const RANKS = [
  { minPct: 90, title: "Coach Level", emoji: "🏆", badge: "Certified Fit IQ", color: "#c6f135", roast: "Okay, are you secretly a PT? Send this to challenge a friend!" },
  { minPct: 75, title: "Iron Scholar", emoji: "🔥", badge: "Sharp Knowledge", color: "#38bdf8", roast: "Serious science game. You dodged almost every gym myth!" },
  { minPct: 55, title: "Program Pro", emoji: "💪", badge: "Solid Foundation", color: "#a78bfa", roast: "Strong base! Save the coach tips you missed and run it back." },
  { minPct: 35, title: "Gym Rookie", emoji: "⚡", badge: "Learning Fast", color: "#fbbf24", roast: "Respect for testing yourself—half the gym falls for these traps!" },
  { minPct: 0,  title: "Bro-Science Survivor", emoji: "😅", badge: "Fresh Start", color: "#ff6b6b", roast: "Good news: fixing just 2–3 of these myths transforms your results!" },
];

/* Helper: build unified Knowledge Library from all modes */
function getKnowledgeLibrary() {
  const lib = [];
  MYTH_FACT_ITEMS.forEach(item => {
    lib.push({
      id: item.id,
      type: "Myth vs Fact",
      category: item.category,
      title: item.statement,
      badge: item.verdict,
      stat: item.stat,
      explanation: item.explanation,
      action: item.action,
    });
  });
  MACRO_CLASH_ITEMS.forEach(item => {
    const win = item.options[item.winner];
    const lose = item.options[1 - item.winner];
    lib.push({
      id: item.id,
      type: "Macro Clash",
      category: item.category,
      title: `${item.prompt} ${win.name} vs ${lose.name}`,
      badge: `${win.name}: ${win.value} ${item.unit}`,
      stat: `${lose.name}: ${lose.value} ${item.unit}`,
      explanation: item.explanation,
      action: item.action,
    });
  });
  SCIENCE_IQ_ITEMS.forEach(item => {
    lib.push({
      id: item.id,
      type: "Science IQ",
      category: item.category,
      title: item.question.replace(/\*\*/g, ""),
      badge: item.options[item.correct],
      stat: item.stat,
      explanation: item.explanation.replace(/\*\*/g, ""),
      action: item.action,
    });
  });
  return lib;
}
