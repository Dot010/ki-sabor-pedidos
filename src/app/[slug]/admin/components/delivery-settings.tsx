"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { DELIVERY_CITIES, groupZonesByCity } from "@/helpers/delivery";
import {
  normalizePhone,
  PHONE_COUNTRIES,
  type PhoneCountry,
} from "@/lib/phone";

import { saveDeliverySettings } from "../actions/settings";

interface DeliverySettingsProps {
  slug: string;
  offersDelivery: boolean;
  offersTakeaway: boolean;
  offersDineIn: boolean;
  deliveryMinimum: number;
  acceptsCashOnDelivery: boolean;
  acceptsCardOnDelivery: boolean;
  pesoRate: number | null;
  whatsapp: string | null;
  zones: { name: string; city: string; fee: number }[];
}

// Money is typed in reais ("7,50") and stored in cents.
const toReais = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
const toCents = (reais: string) => {
  const value = Number(reais.replace(",", "."));
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
};

let nextRowId = 0;
const rowId = () => `zone-${nextRowId++}`;

const DeliverySettings = ({ slug, ...initial }: DeliverySettingsProps) => {
  const [isPending, startTransition] = useTransition();
  const [offers, setOffers] = useState({
    offersDelivery: initial.offersDelivery,
    offersTakeaway: initial.offersTakeaway,
    offersDineIn: initial.offersDineIn,
  });
  const [minimum, setMinimum] = useState(toReais(initial.deliveryMinimum));
  const [payOnDelivery, setPayOnDelivery] = useState({
    acceptsCashOnDelivery: initial.acceptsCashOnDelivery,
    acceptsCardOnDelivery: initial.acceptsCardOnDelivery,
  });
  const [pesoRate, setPesoRate] = useState(
    initial.pesoRate ? toReais(initial.pesoRate) : "",
  );
  const [whatsappCountry, setWhatsappCountry] = useState<PhoneCountry>(
    initial.whatsapp?.startsWith("598") ? "UY" : "BR",
  );
  const [whatsapp, setWhatsapp] = useState(
    initial.whatsapp?.replace(/^(598|55)/, "") ?? "",
  );
  const [zones, setZones] = useState(() =>
    groupZonesByCity(
      initial.zones.map((zone) => ({ ...zone, id: rowId() })),
    ).flatMap((group) =>
      group.zones.map((zone) => ({ ...zone, fee: toReais(zone.fee) })),
    ),
  );

  const updateZone = (id: string, change: Partial<(typeof zones)[number]>) =>
    setZones((rows) =>
      rows.map((row) => (row.id === id ? { ...row, ...change } : row)),
    );

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const deliveryMinimum = toCents(minimum);
    const rate = pesoRate.trim() ? toCents(pesoRate) : null;
    if (pesoRate.trim() && !rate) {
      toast.error("Confira a cotação do peso, tipo 7,20.");
      return;
    }
    const fees = zones.map((zone) => toCents(zone.fee));
    const phone = whatsapp.trim()
      ? normalizePhone(whatsappCountry, whatsapp)
      : null;
    if (deliveryMinimum === null || fees.some((fee) => fee === null)) {
      toast.error("Confira os valores: use números, tipo 7,50.");
      return;
    }
    if (whatsapp.trim() && !phone) {
      toast.error("O WhatsApp da loja está inválido.");
      return;
    }
    startTransition(async () => {
      const result = await saveDeliverySettings(slug, {
        ...offers,
        ...payOnDelivery,
        pesoRate: rate,
        deliveryMinimum,
        whatsapp: phone,
        zones: zones.map((zone, index) => ({
          name: zone.name,
          city: zone.city as (typeof DELIVERY_CITIES)[number],
          fee: fees[index] ?? 0,
        })),
      });
      if (result.ok) toast.success("Delivery salvo");
      else toast.error(result.error);
    });
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">
          Como o cliente pode pedir
        </legend>
        {(
          [
            ["offersDelivery", "Delivery"],
            ["offersTakeaway", "Retirar na loja"],
            ["offersDineIn", "Comer aqui (totem na loja)"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center gap-3 text-sm">
            <Switch
              checked={offers[key]}
              onChange={(e) =>
                setOffers({ ...offers, [key]: e.target.checked })
              }
            />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">
          Pagamento na entrega (além do Pix e cartão online)
        </legend>
        {(
          [
            ["acceptsCashOnDelivery", "Dinheiro"],
            ["acceptsCardOnDelivery", "Maquininha"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center gap-3 text-sm">
            <Switch
              checked={payOnDelivery[key]}
              onChange={(e) =>
                setPayOnDelivery({ ...payOnDelivery, [key]: e.target.checked })
              }
            />
            {label}
          </label>
        ))}
        <div className="space-y-2">
          <Label htmlFor="peso-rate">Cotação do peso uruguaio</Label>
          <div className="flex items-center gap-2 text-sm">
            R$ 1 = $U
            <Input
              id="peso-rate"
              inputMode="decimal"
              placeholder="7,20"
              value={pesoRate}
              onChange={(e) => setPesoRate(e.target.value)}
              className="w-28"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Pro cliente pagar em pesos. Deixa em branco pra aceitar só reais.
          </p>
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="delivery-minimum">Pedido mínimo (R$)</Label>
          <Input
            id="delivery-minimum"
            inputMode="decimal"
            value={minimum}
            onChange={(e) => setMinimum(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Sem contar a taxa. Coloca 0 pra não ter mínimo.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="shop-whatsapp">WhatsApp da loja</Label>
          <div className="flex gap-2">
            <select
              aria-label="País do WhatsApp da loja"
              value={whatsappCountry}
              onChange={(e) =>
                setWhatsappCountry(e.target.value as PhoneCountry)
              }
              className="h-10 rounded-md border border-input bg-background px-2 text-sm"
            >
              {PHONE_COUNTRIES.map(({ code, label }) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
            <Input
              id="shop-whatsapp"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Aparece pra quem não acha o bairro na lista.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Bairros e taxas de entrega</p>
        {zones.map((zone) => (
          <div
            key={zone.id}
            className="grid grid-cols-[minmax(0,1fr)_110px_auto] gap-2 border-b pb-3 sm:grid-cols-[minmax(0,1fr)_180px_110px_auto] sm:items-center sm:border-0 sm:pb-0"
          >
            <Input
              value={zone.name}
              aria-label="Bairro"
              placeholder="Bairro"
              onChange={(e) => updateZone(zone.id, { name: e.target.value })}
              className="col-span-3 sm:col-span-1"
            />
            <select
              value={zone.city}
              aria-label={`Cidade de ${zone.name || "bairro novo"}`}
              onChange={(e) => updateZone(zone.id, { city: e.target.value })}
              className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm"
            >
              {DELIVERY_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <div className="flex min-w-0 items-center gap-1 text-sm">
              R$
              <Input
                value={zone.fee}
                inputMode="decimal"
                aria-label={`Taxa de ${zone.name || "bairro novo"}`}
                onChange={(e) => updateZone(zone.id, { fee: e.target.value })}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remover ${zone.name || "bairro"}`}
              onClick={() =>
                setZones((rows) => rows.filter((row) => row.id !== zone.id))
              }
            >
              <Trash2Icon className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="self-start rounded-full"
          onClick={() =>
            setZones((rows) => [
              ...rows,
              { id: rowId(), name: "", city: DELIVERY_CITIES[0], fee: "0,00" },
            ])
          }
        >
          <PlusIcon className="h-4 w-4" />
          Adicionar bairro
        </Button>
      </div>

      <Button
        type="submit"
        className="self-start rounded-full"
        disabled={isPending}
      >
        Salvar delivery
      </Button>
    </form>
  );
};

export default DeliverySettings;
