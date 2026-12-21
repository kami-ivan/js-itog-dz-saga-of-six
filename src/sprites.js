const FRAME_WIDTH = 112;
const FRAME_HEIGHT = 96;

const ANIMS = [
  'idle',
  'walk',
  'run',
  'attack',
  'block',
  'hurt',
  'death'
];

const CLASS_IDS = {
  'Воин': 'warrior',
  'Лучник': 'archer',
  'Маг': 'mage',
  'Гном': 'dwarf',
  'Арбалетчик': 'crossbowman',
  'Демиург': 'demiurge'
};

const SPRITES = {};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Не загрузился ${src}`));
    image.src = src;
  });
}

export function loadSprites() {
  const tasks = [];

  for (const [description, id] of Object.entries(CLASS_IDS)) {
    SPRITES[description] = {};
    for (const anim of ANIMS) {
      tasks.push(
        loadImage(`./assets/sprites/${id}/${anim}.png`).then((image) => {
          SPRITES[description][anim] = {
            image,
            frames: Math.floor(image.width / FRAME_WIDTH)
          };
        })
      );
    }
  }

  return Promise.all(tasks);
}

export function getSprite(description, anim) {
  const byClass = SPRITES[description] || SPRITES['Воин'];
  if (!byClass) {
    return null;
  }
  return byClass[anim] || null;
}

export function getFrameSize() {
  return { width: FRAME_WIDTH, height: FRAME_HEIGHT };
}
