"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

// three.js is only downloaded where the 3D cup appears.
const Bowl3D = dynamic(() => import("../menu/[productId]/components/bowl-3d"), {
  ssr: false,
});

// The cup on the home page: it fills, the toppings drop in and it keeps turning.
const HeroCup = () => (
  <Bowl3D
    scale={1}
    toppings={["morango", "banana", "nutella", "chantilly"]}
    hint={false}
    label="Copo de açaí da Ki Sabor com morango, banana, Nutella e chantilly"
    fallback={
      <Image
        src="/kisabor/products/acai-ki-sabor.svg"
        alt=""
        fill
        priority
        className="object-contain p-6"
      />
    }
  />
);

export default HeroCup;
