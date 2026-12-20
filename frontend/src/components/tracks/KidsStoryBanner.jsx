import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

function ExplorerIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
    </svg>
  );
}

function BuilderIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="M14 17.5h7M17.5 14v7" />
    </svg>
  );
}

function DetectiveIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="8 9 5 12 8 15" />
      <polyline points="16 9 19 12 16 15" />
      <line x1="13.5" y1="7" x2="10.5" y2="17" />
    </svg>
  );
}

const QUESTS = [
  {
    id: 'detective',
    tag: 'Quest 01',
    Icon: DetectiveIcon,
    name: 'Logic Detective',
    quest: 'Solve puzzles with sequences, loops and smart choices.',
    search: 'Logic',
    difficulty: 'beginner',
  },
  {
    id: 'builder',
    tag: 'Quest 02',
    Icon: BuilderIcon,
    name: 'Web Creator',
    quest: 'Build your own colorful profile card with HTML & CSS.',
    search: 'Web',
    difficulty: 'beginner',
  },
  {
    id: 'explorer',
    tag: 'Quest 03',
    Icon: ExplorerIcon,
    name: 'Python Game Lab',
    quest: 'Code a Magic 8-Ball and secret guessing game in Python.',
    search: 'Python',
    difficulty: 'intermediate',
  },
];

export default function KidsStoryBanner({ onPickQuest }) {
  const [active, setActive] = useState(null);
  const reduceMotion = useReducedMotion();

  const choose = (quest) => {
    const next = active === quest.id ? null : quest.id;
    setActive(next);
    onPickQuest?.(
      next
        ? { q: quest.search, difficulty: quest.difficulty }
        : { q: '', difficulty: 'all' }
    );
  };

  return (
    <section
      aria-labelledby="story-world-title"
      className="rounded-3xl border border-line bg-ink-2 p-5 font-sans text-fg sm:p-8"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
        Kids Explorer · Interactive Quests
      </p>
      <h2 id="story-world-title" className="mt-2 font-display text-2xl sm:text-3xl">
        Welcome to Story World
      </h2>
      <p className="mt-2 max-w-xl text-sm text-fg-muted">
        Pick a character to filter their quests. Select again to show all courses.
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {QUESTS.map((quest, index) => {
          const selected = active === quest.id;
          const Icon = quest.Icon;
          return (
            <motion.li
              key={quest.id}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : index * 0.08 }}
            >
              <motion.button
                type="button"
                aria-pressed={selected}
                onClick={() => choose(quest)}
                whileHover={reduceMotion ? undefined : { y: -4 }}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                className={`flex h-full w-full flex-col justify-between rounded-2xl border p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
                  selected ? 'border-lime bg-ink-3' : 'border-line bg-ink hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex size-10 items-center justify-center rounded-xl border ${
                        selected
                          ? 'border-lime bg-lime text-ink'
                          : 'border-lime/30 bg-lime/10 text-lime'
                      }`}
                    >
                      <Icon />
                    </span>
                    <span className="text-xs font-medium text-fg-muted">{quest.tag}</span>
                  </div>
                  <span className="mt-4 block font-display text-lg text-white">{quest.name}</span>
                  <span className="mt-1 block text-sm text-fg-muted">{quest.quest}</span>
                </div>

                <span className="mt-4 block border-t border-line pt-3 text-xs font-semibold text-lime">
                  {selected ? '✓ Quest active · Click to reset' : 'Start quest →'}
                </span>
              </motion.button>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}