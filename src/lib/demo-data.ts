import { Prisma, PrismaClient } from "@prisma/client";

import { DEMO_LOGIN } from "./demo";
import { hashPassword } from "./password";

// The Mundo Ki Sabor shop (Sant'Ana do Livramento). Used by `prisma db seed`
// and by the daily demo reset. Prices are in cents; images live in
// /public/kisabor. Menu prices come from the shop's Instagram catalogue; the
// topping prices are examples until the shop confirms them.

// Toppings offered on every açaí. `key` is also the 3D preview key.
const toppings = [
  { key: "morango", name: "Morango", price: 400 },
  { key: "banana", name: "Banana", price: 300 },
  { key: "kiwi", name: "Kiwi", price: 400 },
  { key: "leitepo", name: "Leite em pó", price: 300 },
  { key: "granola", name: "Granola", price: 300 },
  { key: "oreo", name: "Oreo", price: 400 },
  { key: "pacoca", name: "Paçoca", price: 300 },
  { key: "nutella", name: "Nutella", price: 500 },
  { key: "condensado", name: "Leite condensado", price: 300 },
  { key: "doceleite", name: "Doce de leite", price: 300 },
  { key: "chantilly", name: "Chantilly", price: 300 },
  { key: "chocobol", name: "Chocobol", price: 300 },
  { key: "raspas", name: "Raspas de chocolate", price: 300 },
];

interface Size {
  name: string;
  // Added to the product price (the smallest size).
  price: number;
  // 3D preview size, for açaí only.
  key?: string;
  isDefault?: boolean;
}

// Açaí sizes; each product says how much the bigger cups add.
const acaiSizes = (
  add500: number,
  add700: number,
  middle = "500 ml",
): Size[] => [
  { key: "size-300", name: "300 ml", price: 0 },
  { key: "size-500", name: middle, price: add500, isDefault: true },
  { key: "size-700", name: "700 ml", price: add700 },
];
const shakeSizes: Size[] = [
  { name: "440 ml", price: 0, isDefault: true },
  { name: "550 ml", price: 300 },
];

interface MenuProduct {
  name: string;
  description: string;
  price: number;
  image: string;
  ingredients: string[];
  sizes?: Size[];
  // Toppings that come with the product: pre-selected and free.
  includedToppings?: string[];
  maxToppings?: number;
}

const shakeFlavors = [
  "KitKat",
  "Oreo",
  "Ovomaltine",
  "Kinder Bueno",
  "Ferrero Rocher",
  "Alpino",
  "Prestígio",
  "Magnum",
  "Ouro Branco",
  "Doce de leite",
  "Nutella",
  "Paçoca",
  "Maracujá",
];
const iceCreams = [
  "Ferrero Rocher",
  "Kinder Bueno",
  "Oreo",
  "KitKat",
  "M&M's",
  "Alpino",
  "Magnum",
  "Prestígio",
];
const imageName = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const menu: Array<{ category: string; products: MenuProduct[] }> = [
  {
    category: "Monta o teu",
    products: [
      {
        name: "Açaí do teu jeito",
        description: "Escolhe o tamanho e até 6 adicionais.",
        price: 1200,
        image: "acai-do-teu-jeito",
        ingredients: ["Açaí"],
        sizes: acaiSizes(800, 1600),
        includedToppings: [],
        maxToppings: 6,
      },
    ],
  },
  {
    category: "Combos de açaí",
    products: [
      {
        name: "Açaí Clássico",
        description:
          "Morango, banana, leite em pó, leite condensado e granola.",
        price: 2500,
        image: "acai-classico",
        ingredients: [
          "Açaí",
          "Morango",
          "Banana",
          "Leite em pó",
          "Leite condensado",
          "Granola",
        ],
        sizes: acaiSizes(800, 1700),
        includedToppings: [
          "morango",
          "banana",
          "leitepo",
          "condensado",
          "granola",
        ],
      },
      {
        name: "Açaí Ki Sabor",
        description:
          "O da casa: morango, leite em pó, Nutella, chocobol e raspas de chocolate.",
        price: 2900,
        image: "acai-ki-sabor",
        ingredients: [
          "Açaí",
          "Morango",
          "Leite em pó",
          "Nutella",
          "Chocobol",
          "Raspas de chocolate",
        ],
        sizes: acaiSizes(800, 1700),
        includedToppings: [
          "morango",
          "leitepo",
          "nutella",
          "chocobol",
          "raspas",
        ],
      },
      {
        name: "Açaí Gourmet",
        description: "Banana, morango e chantilly.",
        price: 2900,
        image: "acai-gourmet",
        ingredients: ["Açaí", "Banana", "Morango", "Chantilly"],
        sizes: acaiSizes(600, 1400, "550 ml"),
        includedToppings: ["banana", "morango", "chantilly"],
      },
      {
        name: "Açaí Tropical",
        description: "Kiwi, banana, morango e granola.",
        price: 2900,
        image: "acai-tropical",
        ingredients: ["Açaí", "Kiwi", "Banana", "Morango", "Granola"],
        sizes: acaiSizes(600, 1400),
        includedToppings: ["kiwi", "banana", "morango", "granola"],
      },
    ],
  },
  {
    category: "Milkshakes",
    products: shakeFlavors.map((flavor) => ({
      name: `Milkshake ${flavor}`,
      description: "Cremoso e gelado, em 440 ou 550 ml.",
      price: 2200,
      image: `milkshake-${imageName(flavor)}`,
      ingredients: ["Sorvete", "Leite", flavor],
      sizes: shakeSizes,
    })),
  },
  {
    category: "Sorvetes especiais",
    products: iceCreams.map((flavor) => ({
      name: `Sorvete ${flavor}`,
      description: "Copo de sorvete com cobertura e o doce por cima.",
      price: 2300,
      image: "sorvete-especial",
      ingredients: ["Sorvete", "Cobertura", flavor],
    })),
  },
];

const optionGroupsFor = (
  product: MenuProduct,
): Prisma.ProductOptionGroupCreateWithoutProductInput[] => {
  const groups: Prisma.ProductOptionGroupCreateWithoutProductInput[] = [];
  if (product.sizes) {
    groups.push({
      name: "Tamanho",
      minSelect: 1,
      maxSelect: 1,
      position: 0,
      options: {
        create: product.sizes.map((size, position) => ({
          name: size.name,
          price: size.price,
          isDefault: size.isDefault ?? false,
          visualKey: size.key ?? null,
          position,
        })),
      },
    });
  }
  if (product.includedToppings) {
    const included = product.includedToppings;
    groups.push({
      name: "Adicionais",
      minSelect: 0,
      maxSelect: product.maxToppings ?? included.length + 2,
      position: 1,
      options: {
        create: toppings.map((topping, position) => ({
          name: topping.name,
          // Toppings that come with the product are free.
          price: included.includes(topping.key) ? 0 : topping.price,
          isDefault: included.includes(topping.key),
          visualKey: topping.key,
          position,
        })),
      },
    });
  }
  return groups;
};

// Neighbourhoods on both sides of the border, with example fees in cents
// until the shop sends its own list. The shop edits them in the admin panel.
const deliveryZones: { city: string; fees: Record<string, number> }[] = [
  {
    city: "Sant'Ana do Livramento",
    fees: {
      Centro: 500,
      Divisa: 500,
      Registro: 600,
      "São Paulo": 700,
      Jardins: 700,
      "Morada da Colina": 700,
      "Parque das Águas": 800,
      "Vila Julieta": 800,
      "Simon Bolívar": 800,
      "Morada de Fátima": 800,
      "São José": 800,
      Tabatinga: 900,
      Queirolo: 900,
      "Nova Livramento": 900,
    },
  },
  {
    city: "Rivera",
    fees: {
      Centro: 700,
      "La Colina": 800,
      "Santa Isabel": 900,
      "Santa Teresa": 900,
      "33 Orientales": 900,
      "Cerro del Estado": 1000,
      "Cerro Bella Vista": 1000,
      Lagunón: 1000,
    },
  },
];

/**
 * Deletes every restaurant (and, in cascade, its menu and orders) and creates
 * the Mundo Ki Sabor shop from scratch.
 */
export const resetDemoData = async (
  client: PrismaClient,
  { alwaysOpen = false }: { alwaysOpen?: boolean } = {},
) => {
  await client.$transaction(
    async (tx: Prisma.TransactionClient) => {
      // Deleting restaurants cascades to categories, products and orders.
      await tx.restaurant.deleteMany();

      const restaurant = await tx.restaurant.create({
        data: {
          name: "Mundo Ki Sabor",
          slug: "kisabor",
          description:
            "Sorvetes, açaí e milkshakes. Pede pelo celular e recebe em casa.",
          avatarImageUrl: "/kisabor/logo.svg",
          coverImageUrl: "/kisabor/cover.svg",
          // Delivery and pick-up; "Comer aqui" is for a kiosk in the shop.
          offersDelivery: true,
          offersTakeaway: true,
          offersDineIn: false,
          deliveryMinimum: 2000,
          // Cash in reais or pesos, or the card machine. Example rate.
          acceptsCashOnDelivery: true,
          acceptsCardOnDelivery: true,
          pesoRate: 720,
          // The WhatsApp on the shop's Instagram.
          whatsapp: "555536214127",
          deliveryZones: {
            create: deliveryZones.flatMap(({ city, fees }) =>
              Object.entries(fees).map(([name, fee]) => ({ name, city, fee })),
            ),
          },
        },
      });

      // Demo login for the admin panel. Change it before going live.
      await tx.user.create({
        data: {
          name: "Equipe Ki Sabor",
          email: DEMO_LOGIN.email,
          passwordHash: await hashPassword(DEMO_LOGIN.password),
          restaurantId: restaurant.id,
        },
      });

      // Open every day from 14:00 to midnight (as on the shop's Instagram),
      // or all day for the demo so it can be shown at any hour.
      await tx.openingHours.createMany({
        data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          opensAt: alwaysOpen ? "00:00" : "14:00",
          closesAt: alwaysOpen ? "23:59" : "00:00",
          restaurantId: restaurant.id,
        })),
      });

      // Categories are created one at a time, in menu order.
      for (const { category, products } of menu) {
        const menuCategory = await tx.menuCategory.create({
          data: { name: category, restaurantId: restaurant.id },
        });
        for (const product of products) {
          await tx.product.create({
            data: {
              name: product.name,
              description: product.description,
              price: product.price,
              imageUrl: `/kisabor/products/${product.image}.svg`,
              ingredients: product.ingredients,
              menuCategoryId: menuCategory.id,
              restaurantId: restaurant.id,
              optionGroups: { create: optionGroupsFor(product) },
            },
          });
        }
      }
    },
    { timeout: 30_000 },
  );
};
