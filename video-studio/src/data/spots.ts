export interface SpotDish {
  src: string;
  title: string;
  mascotLine: string;
}

export interface ChickenSpot {
  rank: number;
  id: string;
  name: string;
  shortName: string;
  neighborhood: string;
  streetAddress: string;
  address: string;
  googleRating: string;
  priceTier: 1 | 2 | 3; // 1 = $, 2 = $$, 3 = $$$
  shortDescription: string;
  dishes: [SpotDish, SpotDish, SpotDish];
  // Normalized map coords on pure_oslo_map_9_16.png (0..100%)
  mapX: number;
  mapY: number;
}

export const KFC_STORO_MAP_COORDS = {
  mapX: 85.0,
  mapY: 7.8,
};

export const CHICKEN_SPOTS: ChickenSpot[] = [
  {
    rank: 1,
    id: '175-c-k-fried',
    name: '175°C K-Fried',
    shortName: '175°C',
    neighborhood: 'Vulkan',
    streetAddress: 'Vulkan 7',
    address: 'Vulkan 7 · Vulkan, Oslo',
    googleRating: '4.8',
    priceTier: 2,
    shortDescription:
      'Seoul-style 100% halal chicken double-fried fresh to order — crispy wings, Yangnyeom & Honey Soy glaze.',
    dishes: [
      {
        src: 'photos/175-c-k-fried/photo-1.webp',
        title: 'K-Fried Wings',
        mascotLine: 'Double-fried Korean wings with chili-spice dip and pickled radish.',
      },
      {
        src: 'photos/175-c-k-fried/photo-0.webp',
        title: 'Yangnyeom & Honey Soy',
        mascotLine: 'Sweet-spicy Yangnyeom and Honey Soy glazed chicken with crispy mandu.',
      },
      {
        src: 'photos/175-c-k-fried/photo-2.webp',
        title: 'Boneless Fried Chicken',
        mascotLine: 'Golden boneless Korean fried chicken cooked fresh per order.',
      },
    ],
    mapX: 45.0,
    mapY: 40.5,
  },
  {
    rank: 2,
    id: 'hot-temper',
    name: 'Hot Temper',
    shortName: 'Hot Temper',
    neighborhood: 'Grünerløkka',
    streetAddress: 'Nordre gate 24',
    address: 'Nordre gate 24 · Grünerløkka',
    googleRating: '4.6',
    priceTier: 1,
    shortDescription:
      "Grünerløkka's Nashville-hot chicken spot — pick your heat level on loaded burgers, tenders & house roast gravy.",
    dishes: [
      {
        src: 'photos/hot-temper/photo-3.webp',
        title: 'Nashville Hot Burger',
        mascotLine: 'Loaded Nashville-hot chicken burger with slaw on toasted brioche.',
      },
      {
        src: 'photos/hot-temper/photo-1.webp',
        title: 'Nashville Fried Chicken',
        mascotLine: 'Full Nashville hot platter with tenders, fries, mash, and house gravy.',
      },
      {
        src: 'photos/hot-temper/photo-4.webp',
        title: 'Tenders & Fries',
        mascotLine: 'Crispy buttermilk tenders and seasoned fries straight from the pass.',
      },
    ],
    mapX: 66.5,
    mapY: 33.5,
  },
  {
    rank: 3,
    id: 'down-south-deli',
    name: 'Down South Deli',
    shortName: 'Down South',
    neighborhood: 'St. Hanshaugen',
    streetAddress: 'Waldemar Thranes gt. 8',
    address: 'Waldemar Thranes gt. 8 · St. Hanshaugen',
    googleRating: '4.6',
    priceTier: 3,
    shortDescription:
      'Southern fried chicken & house Rantziki from the Way Down South crew — crispy thighs, burgers & waffles.',
    dishes: [
      {
        src: 'photos/down-south-deli/photo-2.webp',
        title: 'Fried Chicken Burger',
        mascotLine: 'Thick buttermilk fried chicken burger with melted cheddar and slaw.',
      },
      {
        src: 'photos/down-south-deli/photo-0.webp',
        title: 'Chicken & Waffles',
        mascotLine: 'Southern fried chicken over a warm waffle with maple syrup.',
      },
      {
        src: 'photos/down-south-deli/photo-4.webp',
        title: 'Crispy Fried Thighs',
        mascotLine: 'Spiced Southern fried chicken thighs served with house Rantziki.',
      },
    ],
    mapX: 34.0,
    mapY: 26.5,
  },
  {
    rank: 4,
    id: 'pan-by-bread-n-butter',
    name: "PAN by Bread 'N Butter",
    shortName: 'PAN',
    neighborhood: 'Storo',
    streetAddress: 'Sandakerveien 101B',
    address: 'Sandakerveien 101B · Storo',
    googleRating: '4.6',
    priceTier: 1,
    shortDescription:
      'Japanese bakery 2 min from Storo Mall — crisp Chicken Katsu & Karaage sandos on fluffy house-baked Shokupan.',
    dishes: [
      {
        src: 'photos/pan-by-bread-n-butter/photo-3.webp',
        title: 'Chicken Katsu Sando',
        mascotLine: 'Crispy Chicken Katsu on thick, fluffy house-baked Shokupan.',
      },
      {
        src: 'photos/pan-by-bread-n-butter/photo-1.webp',
        title: 'Chicken Karaage Sando',
        mascotLine: 'Fresh chilled Chicken Karaage sandos ready at the counter.',
      },
      {
        src: 'photos/pan-by-bread-n-butter/photo-0.webp',
        title: 'Japanese Sandos & Buns',
        mascotLine: 'Milk bread sandos, matcha buns, and fresh bakery treats.',
      },
    ],
    mapX: 73.0,
    mapY: 11.8,
  },
];
