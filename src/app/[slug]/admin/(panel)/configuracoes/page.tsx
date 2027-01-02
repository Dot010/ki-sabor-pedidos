import { notFound } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/prisma";

import DeliverySettings from "../../components/delivery-settings";
import SettingsForm from "../../components/settings-form";

interface SettingsPageProps {
  params: Promise<{ slug: string }>;
}

const SettingsPage = async ({ params }: SettingsPageProps) => {
  const { slug } = await params;
  const { restaurantId } = await requireAdmin(slug);
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    include: {
      openingHours: true,
      deliveryZones: { select: { name: true, city: true, fee: true } },
    },
  });
  if (!restaurant) return notFound();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-extrabold">Configurações</h1>
        <p className="text-sm text-muted-foreground">
          As mudanças valem na hora para quem está no cardápio.
        </p>
      </header>
      <SettingsForm
        slug={slug}
        isPaused={restaurant.isPaused}
        name={restaurant.name}
        description={restaurant.description}
        openingHours={restaurant.openingHours}
      />
      <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6">
        <div>
          <h2 className="text-lg font-bold">Delivery</h2>
          <p className="text-sm text-muted-foreground">
            Bairros de Livramento e Rivera, taxas, pedido mínimo e pagamento na
            entrega.
          </p>
        </div>
        <DeliverySettings
          slug={slug}
          offersDelivery={restaurant.offersDelivery}
          offersTakeaway={restaurant.offersTakeaway}
          offersDineIn={restaurant.offersDineIn}
          deliveryMinimum={restaurant.deliveryMinimum}
          acceptsCashOnDelivery={restaurant.acceptsCashOnDelivery}
          acceptsCardOnDelivery={restaurant.acceptsCardOnDelivery}
          pesoRate={restaurant.pesoRate}
          whatsapp={restaurant.whatsapp}
          zones={restaurant.deliveryZones}
        />
      </section>
    </div>
  );
};

export default SettingsPage;
