export const CATEGORIES = [
  {
    id: 'ladies',
    name: 'Ladies Collection',
    slug: 'ladies-collection',
    description: 'Explore our exquisite range of handcrafted suits, lehengas, shararas, and everyday designer wear.',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/1E1687CB-99B0-4DF8-B0A1-477F97E542DC.png?v=1782829448',
    itemCount: 48,
    subcategories: [
      { name: 'Casual Everyday Wear Suits', slug: 'casual-wear', path: '/collection/casual-wear' },
      { name: 'Lehenga Choli', slug: 'lehenga-choli', path: '/collection/lehenga-choli' },
      { name: 'Sharara & Gharara Suits', slug: 'sharara-gharara-suits', path: '/collection/sharara-gharara-suits' },
      { name: 'Salwar Kameez / Suit Sets', slug: 'salwar-kameez-suit-sets', path: '/collection/salwar-kameez-suit-sets' },
      { name: 'Dresses', slug: 'dresses', path: '/collection/dresses' },
    ]
  },
  {
    id: 'kids',
    name: 'Kids Collection',
    slug: 'kids-collection',
    description: 'Charming festive attire and lehenga choli sets crafted with soft linings for your little ones.',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/81c960b0-5c23-4f4c-bd88-2b25f5b5a124.jpg?v=1782834977',
    itemCount: 8,
    subcategories: [
      { name: 'Kids Ethnic Wear', slug: 'kids-ethnic-wear', path: '/collection/kids-collection' },
      { name: 'Kids Lehenga Choli', slug: 'kids-lehenga', path: '/collection/kids-collection' }
    ]
  },
  {
    id: 'unstitched',
    name: 'Unstitched Suits',
    slug: 'unstitched-suits',
    description: 'Premium unstitched dress materials in pure cotton, organza, and silk with designer dupattas.',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/IMG_3452.jpg?v=1782585999',
    itemCount: 12,
    subcategories: [
      { name: 'Cotton Unstitched', slug: 'cotton-unstitched', path: '/collection/unstitched-suits' },
      { name: 'Festive Unstitched', slug: 'festive-unstitched', path: '/collection/unstitched-suits' }
    ]
  },
  {
    id: 'scarves',
    name: 'Scarves & Hijabs',
    slug: 'scarves',
    description: 'Ultra-soft, breathable double-stitched jersey hijabs in over 30 timeless shades.',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/01_-_Light_Grey_4373ac79-46cb-446b-9110-f1f7e79839c2.jpg?v=1791976860',
    itemCount: 31,
    subcategories: [
      { name: 'Premium Jersey Hijabs', slug: 'premium-jersey', path: '/collection/scarves' },
      { name: 'Everyday Scarves', slug: 'everyday-scarves', path: '/collection/scarves' }
    ]
  }
];

export const NAV_CATEGORIES = [
  { name: 'All', path: '/shop' },
  { name: 'Casual Everyday Wear Suits', path: '/collection/casual-wear' },
  { name: 'Salwar Kameez / Suit Sets', path: '/collection/salwar-kameez-suit-sets' },
  { name: 'Dresses', path: '/collection/dresses' },
  { name: 'Lehenga Choli', path: '/collection/lehenga-choli' },
  { name: 'Sharara & Gharara Suits', path: '/collection/sharara-gharara-suits' },
  { name: 'Kids Collection', path: '/collection/kids-collection' },
  { name: 'Unstitched Suits', path: '/collection/unstitched-suits' },
  { name: 'Scarves', path: '/collection/scarves' }
];

export const WOMENS_MENU_GROUPS = [
  'SHOP BY STYLE',
  'OCCASION WEAR',
  'ACCESSORIES'
];

export const KIDS_MENU_GROUPS = [
  'KIDS ETHNIC WEAR',
  'KIDS OCCASIONS'
];

export const HIJAB_MENU_GROUPS = [
  'HIJAB BY FABRIC & STYLE'
];

export const HIJAB_MENU_CATEGORIES = [
  {
    name: "All Women's Hijab",
    slug: 'womens-hijab-all',
    path: '/womens-hijab',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/1_6.png?v=1792735742',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Cotton Silk',
    slug: 'hijab-cotton-silk',
    path: '/womens-hijab/cotton-silk',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/3_5.png?v=1792737209',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Double Stitched',
    slug: 'hijab-double-stitched',
    path: '/womens-hijab/double-stitched',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/18.png?v=1792643650',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Linen',
    slug: 'hijab-linen',
    path: '/womens-hijab/linen',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/2_4.png?v=1792744772',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Jersey',
    slug: 'hijab-jersey',
    path: '/womens-hijab/jersey',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/2_3.png?v=1792735899',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  }
];

export const MEGA_MENU_GROUPS = [
  'SHOP BY STYLE',
  'OCCASION WEAR',
  'FOR KIDS',
  'ACCESSORIES'
];

export const KIDS_MENU_CATEGORIES = [
  {
    name: 'All kids collection',
    slug: 'kids-all',
    path: '/collection/kids-collection',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/81c960b0-5c23-4f4c-bd88-2b25f5b5a124.jpg?v=1782834977',
    badge: null,
    group: 'KIDS ETHNIC WEAR',
    featuredTitle: 'All Kids Collection',
    featuredSubtitle: 'Soft cotton-lined lehengas, shararas, and festive kurta sets for kids.'
  },
  {
    name: 'Sharara',
    slug: 'kids-sharara',
    path: '/collection/kids-collection?style=sharara',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/73884843-67b8-447f-a730-d7f475dd6f99.jpg?v=1792822254',
    badge: null,
    group: 'KIDS ETHNIC WEAR',
    featuredTitle: 'Kids Sharara Sets',
    featuredSubtitle: 'Breathable festive shararas and kurta sets for family celebrations.'
  },
  {
    name: 'Salwar Suit',
    slug: 'kids-salwar-suit',
    path: '/collection/kids-collection?style=salwar-suit',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/a3ab9a60-adc8-4b4d-9156-df7d3b8768cb.jpg?v=1792839211',
    badge: null,
    group: 'KIDS ETHNIC WEAR',
    featuredTitle: 'Kids Salwar Suits',
    featuredSubtitle: 'Comfortable Patiala and classic salwar suits for kids.'
  },
  {
    name: 'Dresses',
    slug: 'kids-dresses',
    path: '/collection/kids-collection?style=dresses',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/01c8812d-68ef-4cdb-8c66-358b169a9efd.jpg?v=1792821352',
    badge: null,
    group: 'KIDS OCCASIONS',
    featuredTitle: 'Kids Festive Dresses',
    featuredSubtitle: 'Graceful ethnic dresses and gowns for celebrations.'
  },
  {
    name: 'Lehnga',
    slug: 'kids-lehenga',
    path: '/collection/kids-collection?style=lehenga',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/aae0a724-8a1a-49b2-9e32-f06cd08d40f1.jpg?v=1792821054',
    badge: null,
    group: 'KIDS OCCASIONS',
    featuredTitle: 'Kids Lehnga Choli',
    featuredSubtitle: 'Lightweight net & silk lehengas designed for comfortable twirls.'
  }
];

export const MEGA_MENU_CATEGORIES = [
  {
    name: 'Shop All',
    slug: 'shop-all',
    path: '/shop',
    image: '/hero-collection-1.png',
    badge: null,
    group: 'SHOP BY STYLE',
    featuredTitle: 'Festive Edit — Up to 50% Off',
    featuredSubtitle: 'Explore every handcrafted suit, lehenga, and ethnic essential.'
  },
  {
    name: 'Casual Everyday Wear Suits',
    slug: 'casual-wear',
    path: '/collection/casual-wear',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/1E1687CB-99B0-4DF8-B0A1-477F97E542DC.png?v=1782829448',
    badge: null,
    group: 'SHOP BY STYLE',
    featuredTitle: 'Everyday Cotton Luxury',
    featuredSubtitle: 'Breathable 3-piece suits with intricate neck patches and dupattas.'
  },
  {
    name: 'Salwar Kameez / Suit Sets',
    slug: 'salwar-kameez-suit-sets',
    path: '/collection/salwar-kameez-suit-sets',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/3A946126-52FC-4483-B2FA-DA3763993990.jpg?v=1782935535',
    badge: 'Bestseller',
    group: 'SHOP BY STYLE',
    featuredTitle: 'Classic Salwar Kameez Sets',
    featuredSubtitle: 'Signature thread & zarkan embroidery in soft slub cotton.'
  },
  {
    name: 'Unstitched Suits',
    slug: 'unstitched-suits',
    path: '/collection/unstitched-suits',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/IMG_3452.jpg?v=1782585999',
    badge: null,
    group: 'SHOP BY STYLE',
    featuredTitle: 'Unstitched Dress Materials',
    featuredSubtitle: 'Pure cotton & silk fabrics with designer dupattas tailored to your fit.'
  },
  {
    name: 'Lehenga Choli',
    slug: 'lehenga-choli',
    path: '/collection/lehenga-choli',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/85338475-1595-428f-853e-2a98d857df58.jpg?v=1782836139',
    badge: 'Trending',
    group: 'OCCASION WEAR',
    featuredTitle: 'Royal Lehenga Choli Edit',
    featuredSubtitle: 'Digital print silk and embroidered lehengas made for wedding season.'
  },
  {
    name: 'Sharara & Gharara Suits',
    slug: 'sharara-gharara-suits',
    path: '/collection/sharara-gharara-suits',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/8a9d93c1-7f57-4374-acdd-49962b2aebd5.jpg?v=1782834331',
    badge: 'New',
    group: 'OCCASION WEAR',
    featuredTitle: 'Festive Sharara & Gharara',
    featuredSubtitle: 'Glamorous tiered silhouettes with sequin work and contrast dupattas.'
  },
  {
    name: 'Dresses',
    slug: 'dresses',
    path: '/collection/dresses',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/f538d757-c6f8-4301-9506-bf3db12c5191.jpg?v=1784394841',
    badge: null,
    group: 'OCCASION WEAR',
    featuredTitle: 'Saree-Drape Gowns & Dresses',
    featuredSubtitle: 'Contemporary georgette drapes with hand-embroidered belts.'
  },
  {
    name: 'Kids Collection',
    slug: 'kids-collection',
    path: '/collection/kids-collection',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/81c960b0-5c23-4f4c-bd88-2b25f5b5a124.jpg?v=1782834977',
    badge: null,
    group: 'FOR KIDS',
    featuredTitle: 'Little Heritage Festive Wear',
    featuredSubtitle: 'Soft cotton-lined lehengas and kurta sets crafted for kids.'
  },
  {
    name: 'Scarves',
    slug: 'scarves',
    path: '/collection/scarves',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/01_-_Light_Grey_4373ac79-46cb-446b-9110-f1f7e79839c2.jpg?v=1791976860',
    badge: 'Bestseller',
    group: 'ACCESSORIES',
    featuredTitle: 'Premium Jersey Hijabs',
    featuredSubtitle: 'Ultra-soft, double-stitched hijabs in 30+ pastel and earthy shades.'
  }
];

export const SIGNATURE_COLLECTIONS = [
  {
    id: 'casual-wear',
    title: 'Casual Wear',
    subtitle: 'Pure Cotton Comfort',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/1E1687CB-99B0-4DF8-B0A1-477F97E542DC.png?v=1782829448',
    link: '/collection/casual-wear',
    tag: 'Daily Chic'
  },
  {
    id: 'sharara',
    title: 'Sharara & Gharara',
    subtitle: 'Festive Twirls & Embroidery',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/8a9d93c1-7f57-4374-acdd-49962b2aebd5.jpg?v=1782834331',
    link: '/collection/sharara-gharara-suits',
    tag: 'Wedding & Parties'
  },
  {
    id: 'kids-wear',
    title: 'Kids Wear',
    subtitle: 'Adorable Heritage Fits',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/81c960b0-5c23-4f4c-bd88-2b25f5b5a124.jpg?v=1782834977',
    link: '/collection/kids-collection',
    tag: 'Mini Ethnic'
  },
  {
    id: 'lehenga',
    title: 'Lehenga Choli',
    subtitle: 'Timeless Royal Silhouettes',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/85338475-1595-428f-853e-2a98d857df58.jpg?v=1782836139',
    link: '/collection/lehenga-choli',
    tag: 'Occasion Wear'
  },
  {
    id: 'salwar-suits',
    title: 'Salwar Kameez Sets',
    subtitle: 'Thread & Zarkan Work',
    image: 'https://cdn.shopify.com/s/files/1/1083/5361/8269/files/3A946126-52FC-4483-B2FA-DA3763993990.jpg?v=1782935535',
    link: '/collection/salwar-kameez-suit-sets',
    tag: 'Best Sellers'
  }
];
