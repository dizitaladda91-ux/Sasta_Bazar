export const CATEGORIES = [
  {
    id: 'ladies',
    name: 'Ladies Collection',
    slug: 'ladies-collection',
    description: 'Explore our exquisite range of handcrafted suits, lehengas, shararas, and everyday designer wear.',
    image: '/products/1E1687CB-99B0-4DF8-B0A1-477F97E542DC-3284e568.png',
    itemCount: 48,
    subcategories: [
      { name: 'Lehnga', slug: 'lehenga-choli', path: '/collection/lehenga-choli' },
      { name: 'Sharara', slug: 'sharara-gharara-suits', path: '/collection/sharara-gharara-suits' },
      { name: 'Suit', slug: 'salwar-kameez-suit-sets', path: '/collection/salwar-kameez-suit-sets' },
      { name: 'Dresses', slug: 'dresses', path: '/collection/dresses' },
      { name: 'Unstitched suit', slug: 'unstitched-suits', path: '/collection/unstitched-suits' }
    ]
  },
  {
    id: 'kids',
    name: 'Kids Collection',
    slug: 'kids-collection',
    description: 'Charming festive attire and lehenga choli sets crafted with soft linings for your little ones.',
    image: '/products/81c960b0-5c23-4f4c-bd88-2b25f5b5a124-c5103854.jpg',
    itemCount: 8,
    subcategories: [
      { name: 'Sharara', slug: 'kids-sharara', path: '/collection/kids-collection?style=sharara' },
      { name: 'Salwar suit', slug: 'kids-salwar-suit', path: '/collection/kids-collection?style=salwar-suit' },
      { name: 'Dresses', slug: 'kids-dresses', path: '/collection/kids-collection?style=dresses' },
      { name: 'Lehnga', slug: 'kids-lehenga', path: '/collection/kids-collection?style=lehenga' }
    ]
  },
  {
    id: 'unstitched',
    name: 'Unstitched Suits',
    slug: 'unstitched-suits',
    description: 'Premium unstitched dress materials in pure cotton, organza, and silk with designer dupattas.',
    image: '/products/IMG_3452-4c359870.jpg',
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
    image: '/products/01_-_Light_Grey_4373ac79-46cb-446b-9110-f1f7e79839c2-688341ee.jpg',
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
  'OCCASION WEAR'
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
    image: '/products/1_6-98fb32aa.png',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Cotton Silk',
    slug: 'hijab-cotton-silk',
    path: '/womens-hijab/cotton-silk',
    image: '/products/3_5-31c1f50a.png',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Double Stitched',
    slug: 'hijab-double-stitched',
    path: '/womens-hijab/double-stitched',
    image: '/products/18-b141a2db.png',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Linen',
    slug: 'hijab-linen',
    path: '/womens-hijab/linen',
    image: '/products/2_4-bcf1cb19.png',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Jersey',
    slug: 'hijab-jersey',
    path: '/womens-hijab/jersey',
    image: '/products/2_3-341a811f.png',
    badge: null,
    group: 'HIJAB BY FABRIC & STYLE'
  },
  {
    name: 'Shifon',
    slug: 'hijab-shifon',
    path: '/womens-hijab/shifon',
    image: '/hero-collection-1.png',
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
    name: 'Sharara',
    slug: 'kids-sharara',
    path: '/collection/kids-collection?style=sharara',
    image: '/kids-editorial.jpg',
    badge: null,
    group: 'KIDS ETHNIC WEAR',
    featuredTitle: 'Kids Sharara Sets',
    featuredSubtitle: 'Breathable festive shararas for family celebrations.'
  },
  {
    name: 'Salwar suit',
    slug: 'kids-salwar-suit',
    path: '/collection/kids-collection?style=salwar-suit',
    image: '/products/81c960b0-5c23-4f4c-bd88-2b25f5b5a124-c5103854.jpg',
    badge: null,
    group: 'KIDS ETHNIC WEAR',
    featuredTitle: 'Kids Salwar Suit Sets',
    featuredSubtitle: 'Comfortable Patiala and classic salwar suits tailored for kids.'
  },
  {
    name: 'Dresses',
    slug: 'kids-dresses',
    path: '/collection/kids-collection?style=dresses',
    image: '/products/01c8812d-68ef-4cdb-8c66-358b169a9efd-b80fd5d3.jpg',
    badge: null,
    group: 'KIDS OCCASIONS',
    featuredTitle: 'Kids Festive Dresses',
    featuredSubtitle: 'Graceful ethnic dresses and gowns for celebrations.'
  },
  {
    name: 'Lehnga',
    slug: 'kids-lehenga',
    path: '/collection/kids-collection?style=lehenga',
    image: '/products/aae0a724-8a1a-49b2-9e32-f06cd08d40f1-d652fc43.jpg',
    badge: null,
    group: 'KIDS OCCASIONS',
    featuredTitle: 'Kids Lehnga Choli',
    featuredSubtitle: 'Lightweight net & silk lehengas designed for comfortable twirls.'
  }
];

export const MEGA_MENU_CATEGORIES = [
  {
    name: 'Lehnga',
    slug: 'lehenga-choli',
    path: '/collection/lehenga-choli',
    image: '/products/85338475-1595-428f-853e-2a98d857df58-e159da58.jpg',
    badge: 'Trending',
    group: 'OCCASION WEAR',
    featuredTitle: 'Royal Lehenga Choli Edit',
    featuredSubtitle: 'Digital print silk and embroidered lehengas made for wedding season.'
  },
  {
    name: 'Sharara',
    slug: 'sharara-gharara-suits',
    path: '/collection/sharara-gharara-suits',
    image: '/products/8a9d93c1-7f57-4374-acdd-49962b2aebd5-eede32a7.jpg',
    badge: 'New',
    group: 'OCCASION WEAR',
    featuredTitle: 'Festive Sharara & Gharara',
    featuredSubtitle: 'Glamorous tiered silhouettes with sequin work and contrast dupattas.'
  },
  {
    name: 'Suit',
    slug: 'salwar-kameez-suit-sets',
    path: '/collection/salwar-kameez-suit-sets',
    image: '/products/3A946126-52FC-4483-B2FA-DA3763993990-d8042722.jpg',
    badge: 'Bestseller',
    group: 'SHOP BY STYLE',
    featuredTitle: 'Classic Salwar Kameez Sets',
    featuredSubtitle: 'Signature thread & zarkan embroidery in soft slub cotton.'
  },
  {
    name: 'Dresses',
    slug: 'dresses',
    path: '/collection/dresses',
    image: '/products/f538d757-c6f8-4301-9506-bf3db12c5191-6f9043a0.jpg',
    badge: null,
    group: 'OCCASION WEAR',
    featuredTitle: 'Saree-Drape Gowns & Dresses',
    featuredSubtitle: 'Contemporary georgette drapes with hand-embroidered belts.'
  },
  {
    name: 'Unstitched suit',
    slug: 'unstitched-suits',
    path: '/collection/unstitched-suits',
    image: '/products/IMG_3452-4c359870.jpg',
    badge: null,
    group: 'SHOP BY STYLE',
    featuredTitle: 'Unstitched Dress Materials',
    featuredSubtitle: 'Pure cotton & silk fabrics with designer dupattas tailored to your fit.'
  },
  {
    name: 'Kids Collection',
    slug: 'kids-collection',
    path: '/collection/kids-collection',
    image: '/products/81c960b0-5c23-4f4c-bd88-2b25f5b5a124-c5103854.jpg',
    badge: null,
    group: 'FOR KIDS',
    featuredTitle: 'Little Heritage Festive Wear',
    featuredSubtitle: 'Soft cotton-lined lehengas and kurta sets crafted for kids.'
  }
];

export const SIGNATURE_COLLECTIONS = [
  {
    id: 'casual-wear',
    title: 'Casual Wear',
    subtitle: 'Pure Cotton Comfort',
    image: '/Dress.png',
    link: '/collection/casual-wear',
    tag: 'Daily Chic'
  },
  {
    id: 'sharara',
    title: 'Sharara & Gharara',
    subtitle: 'Festive Twirls & Embroidery',
    image: '/Pre-Drapped Saree.png',
    link: '/collection/sharara-gharara-suits',
    tag: 'Wedding & Parties'
  },
  {
    id: 'kids-wear',
    title: 'Kids Wear',
    subtitle: 'Adorable Heritage Fits',
    image: '/Kids.png',
    link: '/collection/kids-collection',
    tag: 'Mini Ethnic'
  },
  {
    id: 'lehenga',
    title: 'Lehenga Choli',
    subtitle: 'Timeless Royal Silhouettes',
    image: '/Lehenga.png',
    link: '/collection/lehenga-choli',
    tag: 'Occasion Wear'
  },
  {
    id: 'salwar-suits',
    title: 'Salwar Kameez Sets',
    subtitle: 'Thread & Zarkan Work',
    image: '/Suit.png',
    link: '/collection/salwar-kameez-suit-sets',
    tag: 'Best Sellers'
  }
];
