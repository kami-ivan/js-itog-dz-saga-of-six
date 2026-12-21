export const HERO_COLORS = {
  'Воин': '#b0413e',
  'Лучник': '#3f7d4f',
  'Маг': '#3f5f9a',
  'Гном': '#c8873f',
  'Арбалетчик': '#3f8a86',
  'Демиург': '#7a4a9a'
};

const FALLBACK_COLOR = '#8a8f98';

export function getHeroColor(description) {
  return HERO_COLORS[description] || FALLBACK_COLOR;
}
