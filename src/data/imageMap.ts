/**
 * Central Image Source Map (src/data/imageMap.ts)
 *
 * Every hero slide, marquee item, chef salad, and builder ingredient photo
 * is mapped in this single file to reliable studio photographs in /public/images/.
 * Zero external image API keys required.
 */

export const IMAGE_MAP: Record<string, string> = {
  // Hero Slides & Brand Visuals
  'hero-spread': '/images/hero-spread.jpg',
  'botanical-harvest': '/images/botanical-harvest.jpg',
  'fresh-herbs-fruits': '/images/fresh-herbs-fruits.jpg',

  // Chef-Crafted Salads (13 unique)
  'mediterranean-quinoa': '/images/mediterranean-quinoa.jpg',
  'salmon-avocado': '/images/salmon-avocado.jpg',
  'rainbow-tofu': '/images/rainbow-tofu.jpg',
  'kale-caesar': '/images/kale-caesar.jpg',
  'berry-spinach': '/images/berry-spinach.jpg',
  'southwest-paneer': '/images/southwest-paneer.jpg',
  'green-detox': '/images/green-detox.jpg',
  'double-protein-chicken-cobb': '/images/double-chicken-cobb.jpg',
  'lean-chicken-mint-greens': '/images/lean-chicken-mint.jpg',
  'vegan-chickpea-mezze': '/images/vegan-chickpea-mezze.jpg',
  'keto-salmon-walnut-spinach': '/images/keto-salmon-walnut.jpg',
  'fiesta-vegan-black-bean': '/images/fiesta-black-bean.jpg',
  'low-carb-tofu-edamame': '/images/lowcarb-tofu-edamame.jpg',

  // Bases (6 unique)
  'baby-spinach': '/images/ing-baby-spinach.jpg',
  'massaged-kale': '/images/ing-massaged-kale.jpg',
  'crisp-romaine': '/images/ing-crisp-romaine.jpg',
  'tri-color-quinoa': '/images/ing-tri-quinoa.jpg',
  'arugula-greens': '/images/ing-arugula-greens.jpg',
  'spring-mix': '/images/ing-spring-mix.jpg',

  // Proteins (7 unique)
  'herb-grilled-chicken': '/images/ing-grilled-chicken.jpg',
  'wild-seared-salmon': '/images/ing-seared-salmon.jpg',
  'crispy-sesame-tofu': '/images/ing-crispy-tofu.jpg',
  'spiced-grilled-paneer': '/images/ing-spiced-paneer.jpg',
  'soft-boiled-egg': '/images/ing-soft-boiled-egg.jpg',
  'roasted-chickpeas': '/images/ing-roasted-chickpeas.jpg',
  'black-beans': '/images/ing-black-beans.jpg',

  // Veggies (9 unique)
  'cherry-tomatoes': '/images/ing-cherry-tomatoes.jpg',
  'english-cucumber': '/images/ing-english-cucumber.jpg',
  'ripe-avocado': '/images/ing-ripe-avocado.jpg',
  'purple-cabbage': '/images/ing-purple-cabbage.jpg',
  'shelled-edamame': '/images/ing-shelled-edamame.jpg',
  'charred-sweet-corn': '/images/ing-charred-corn.jpg',
  'rainbow-bell-peppers': '/images/ing-bell-peppers.jpg',
  'shredded-carrots': '/images/ing-shredded-carrots.jpg',
  'sugar-snap-peas': '/images/ing-snap-peas.jpg',

  // Toppings (8 unique)
  'feta-crumbles': '/images/ing-feta-cheese.jpg',
  'creamy-goat-cheese': '/images/ing-goat-cheese.jpg',
  'shaved-parmesan': '/images/ing-shaved-parmesan.jpg',
  'toasted-walnuts': '/images/ing-walnuts-seeds.jpg',
  'pumpkin-seeds': '/images/ing-pumpkin-seeds.jpg',
  'organic-hemp-hearts': '/images/ing-hemp-hearts.jpg',
  'fresh-blueberries': '/images/ing-berries-pomegranate.jpg',
  'pomegranate-arils': '/images/ing-pomegranate-arils.jpg',

  // Dressings (6 unique)
  'lemon-herb-vinaigrette': '/images/ing-herb-vinaigrette.jpg',
  'greek-yogurt-caesar': '/images/ing-yogurt-caesar.jpg',
  'lemon-tahini-swirl': '/images/ing-lemon-tahini.jpg',
  'cilantro-lime-yogurt': '/images/ing-cilantro-lime.jpg',
  'aged-balsamic-glaze': '/images/ing-balsamic-glaze.jpg',
  'mint-citrus-cold-press': '/images/ing-mint-citrus.jpg',
};

export function getImageUrl(slug: string): string {
  return IMAGE_MAP[slug] || `/images/${slug}.jpg`;
}
