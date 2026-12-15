export interface PressLogoItem {
  id: string;
  name: string;
  presetKey?: 'forbes' | 'yourstory' | 'ycombinator' | 'toi' | 'economictimes' | 'techcrunch' | 'custom';
  logoUrl?: string;
  isActive: boolean;
}

export interface PressLogosConfig {
  enabled: boolean;
  logos: PressLogoItem[];
}

export const DEFAULT_PRESS_LOGOS_CONFIG: PressLogosConfig = {
  enabled: true,
  logos: [
    {
      id: 'press-forbes',
      name: 'Forbes',
      presetKey: 'forbes',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/db/Forbes_logo.svg',
      isActive: true,
    },
    {
      id: 'press-yourstory',
      name: 'YourStory',
      presetKey: 'yourstory',
      isActive: true,
    },
    {
      id: 'press-yc',
      name: 'Y Combinator',
      presetKey: 'ycombinator',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Y_Combinator_logo.svg',
      isActive: true,
    },
    {
      id: 'press-toi',
      name: 'The Times of India',
      presetKey: 'toi',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/7a/The_times_of_india.svg',
      isActive: true,
    },
    {
      id: 'press-techcrunch',
      name: 'TechCrunch',
      presetKey: 'techcrunch',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b9/TechCrunch_logo.svg',
      isActive: true,
    },
    {
      id: 'press-et',
      name: 'The Economic Times',
      presetKey: 'economictimes',
      logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/98/The_Economic_Times_logo.svg',
      isActive: true,
    },
  ],
};
