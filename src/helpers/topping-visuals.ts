// Colors used for the topping dots in the picker and for the 3D bowl.
// The key is the option's visualKey (see src/lib/demo-data.ts).
export const toppingColors: Record<string, string> = {
  morango: "#D9243F",
  banana: "#F3E3A0",
  kiwi: "#7DB83A",
  leitepo: "#FFFFFF",
  granola: "#B07A3C",
  oreo: "#26211F",
  pacoca: "#D7A465",
  nutella: "#5B3420",
  condensado: "#FFF3DA",
  doceleite: "#B9772F",
  chantilly: "#FFFDF8",
  chocobol: "#4A2A1A",
  raspas: "#3B2314",
};

// How much bigger the bowl looks for each size option.
export const sizeScales: Record<string, number> = {
  "size-300": 0.84,
  "size-500": 1,
  "size-700": 1.13,
};
