/* PT ALISH – FITNESS JOURNAL: the article list.
   To publish a new article: copy article-template.html into a new folder (journal/<slug>/index.html),
   write it, then add one entry here with published: true. Newest first. */
window.JOURNAL_CATEGORIES = ['Fitness Fundamentals', 'Muscle & Strength', 'Nutrition', 'Fat Loss', 'Recovery & Health', 'Training Science'];
window.JOURNAL_POSTS = [
  { slug: 'why-everyone-should-exercise', title: 'Why Should Everyone Exercise?', category: 'Fitness Fundamentals', minutes: 6, date: '2026-12-13', featured: true, published: true,
    excerpt: 'What the WHO and NHS actually recommend, what regular movement does for your heart, muscles, bones and mind, and how to start without overdoing it.',
    cover: 'img/why-everyone-should-exercise.svg' },
  { slug: 'weight-gain-vs-muscle-gain', title: 'Weight Gain vs. Muscle Gain', category: 'Muscle & Strength', minutes: 6, date: '2026-12-13', published: true,
    excerpt: 'The scale goes up, but is it muscle? Why body weight is a mix of many things, how fast muscle really grows and how to track the right progress.',
    cover: 'img/weight-gain-vs-muscle-gain.svg' },
  { slug: 'how-muscle-growth-works', title: 'How Does Muscle Growth Actually Work?', category: 'Training Science', minutes: 7, date: '2026-12-13', published: true,
    excerpt: 'From muscle protein synthesis to mechanical tension: the science of hypertrophy explained simply, with what it means for your training.',
    cover: 'img/how-muscle-growth-works.svg' },
  { title: 'What Happens to Your Body When You Stop Exercising?', category: 'Fitness Fundamentals' },
  { title: 'Why Is Strength Training Important?', category: 'Muscle & Strength' },
  { title: 'How Much Protein Do You Really Need?', category: 'Nutrition' },
  { title: 'Calories Explained', category: 'Nutrition' },
  { title: 'How Does Fat Loss Actually Work?', category: 'Fat Loss' },
  { title: 'Can You Build Muscle and Lose Fat at the Same Time?', category: 'Fat Loss' },
  { title: 'Why Is Sleep Important for Muscle Growth?', category: 'Recovery & Health' },
  { title: 'Progressive Overload Explained', category: 'Training Science' },
  { title: 'Why Do We Need Recovery?', category: 'Recovery & Health' }
];
