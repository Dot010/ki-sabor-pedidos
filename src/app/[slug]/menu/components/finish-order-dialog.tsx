"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useParams } from "next/navigation";
import { useContext, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useDemoMode } from "@/components/demo-mode";
import PhoneInput, { checkPhone, phoneFields } from "@/components/phone-input";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { groupZonesByCity, missingForMinimum } from "@/helpers/delivery";
import { formatCurrency } from "@/helpers/format-currency";
import { DEMO_TEST_CARD } from "@/lib/demo";
import { generateTestPhone, normalizePhone, whatsappUrl } from "@/lib/phone";

import { createOrder } from "../actions/create-order";
import { createStripeCheckout } from "../actions/create-stripe-checkout";
import { CartContext } from "../contexts/cart";
import { useDelivery } from "../contexts/delivery";

// The address fields are only required for delivery orders.
const makeFormSchema = (isDelivery: boolean) =>
  z
    .object({
      name: z.string().trim().min(1, {
        message: "O nome é obrigatório.",
      }),
      ...phoneFields,
      deliveryZoneId: z.string().optional(),
      deliveryAddress: z.string().trim().max(120).optional(),
      deliveryComplement: z.string().trim().max(80).optional(),
      deliveryReference: z.string().trim().max(120).optional(),
    })
    .superRefine((value, ctx) => {
      checkPhone(value, ctx);
      if (!isDelivery) return;
      if (!value.deliveryZoneId) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryZoneId"],
          message: "Escolhe o teu bairro.",
        });
      }
      if (!value.deliveryAddress || value.deliveryAddress.length < 4) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryAddress"],
          message: "Coloca a rua e o número.",
        });
      }
    });

type FormSchema = z.infer<ReturnType<typeof makeFormSchema>>;

interface FinishOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FinishOrderDialog = ({ open, onOpenChange }: FinishOrderDialogProps) => {
  const { slug } = useParams<{ slug: string }>();
  const { items, total: subtotal } = useContext(CartContext);
  const { consumptionMethod, isDelivery, zones, minimum, whatsapp } =
    useDelivery();
  const [isLoading, setIsLoading] = useState(false);
  const isDemo = useDemoMode();
  const formSchema = useMemo(() => makeFormSchema(isDelivery), [isDelivery]);
  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      phoneCountry: "BR",
      phone: "",
      deliveryZoneId: "",
      deliveryAddress: "",
      deliveryComplement: "",
      deliveryReference: "",
    },
    shouldUnregister: true,
  });

  const zoneGroups = useMemo(() => groupZonesByCity(zones), [zones]);
  const zone = zones.find((z) => z.id === form.watch("deliveryZoneId"));
  const deliveryFee = isDelivery && zone ? zone.fee : 0;
  const missing = isDelivery ? missingForMinimum(subtotal, minimum) : 0;

  const onSubmit = async (data: FormSchema) => {
    setIsLoading(true);
    try {
      const order = await createOrder({
        consumptionMethod,
        // The schema already checked it, so this is never null here.
        customerPhone: normalizePhone(data.phoneCountry, data.phone) ?? "",
        customerName: data.name,
        delivery: isDelivery
          ? {
              zoneId: data.deliveryZoneId ?? "",
              address: data.deliveryAddress ?? "",
              complement: data.deliveryComplement || undefined,
              reference: data.deliveryReference || undefined,
            }
          : undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          optionIds: item.options.map((option) => option.id),
          notes: item.notes,
        })),
        slug,
      });
      if (!order.ok) {
        toast.error(order.error);
        setIsLoading(false);
        return;
      }
      const checkout = await createStripeCheckout(order.orderId);
      if (!checkout.ok) {
        toast.error(checkout.error);
        setIsLoading(false);
        return;
      }
      // Keep the button loading while the browser goes to Stripe.
      window.location.assign(checkout.url);
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível finalizar o pedido. Tente novamente.");
      setIsLoading(false);
    }
  };

  const fillTestData = () => {
    form.setValue("name", "Visitante", { shouldValidate: true });
    form.setValue("phoneCountry", "BR");
    form.setValue("phone", generateTestPhone(), { shouldValidate: true });
    if (isDelivery && zoneGroups[0]) {
      form.setValue("deliveryZoneId", zoneGroups[0].zones[0].id, {
        shouldValidate: true,
      });
      form.setValue("deliveryAddress", "Rua dos Andradas, 100", {
        shouldValidate: true,
      });
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-w-lg">
        <DrawerHeader>
          <DrawerTitle>Finalizar pedido</DrawerTitle>
          <DrawerDescription>
            {isDelivery
              ? "Pra onde vai o teu pedido? O WhatsApp é por onde a loja fala contigo."
              : "Coloca teu nome e WhatsApp. É por ele que tu acompanha o pedido."}
          </DrawerDescription>
        </DrawerHeader>
        {/* Scrolls on small phones, where the delivery form is taller than the screen. */}
        <div className="max-h-[72dvh] overflow-y-auto p-5">
          {isDemo && (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-secondary p-4 text-sm">
              <p>
                <strong>Demonstração:</strong> nenhuma cobrança é real. No
                pagamento, use o cartão{" "}
                <strong className="whitespace-nowrap">{DEMO_TEST_CARD}</strong>,
                com qualquer data futura e qualquer CVC.
              </p>
              <Button
                type="button"
                variant="outline"
                className="self-start rounded-full"
                onClick={fillTestData}
              >
                Preencher com dados de teste
              </Button>
            </div>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teu nome</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={
                          isDelivery
                            ? "Quem vai receber"
                            : "Pra te chamar no balcão"
                        }
                        autoComplete="name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teu WhatsApp</FormLabel>
                    <FormControl>
                      <PhoneInput
                        country={form.watch("phoneCountry")}
                        countrySelect={form.register("phoneCountry")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isDelivery && (
                <>
                  <FormField
                    control={form.control}
                    name="deliveryZoneId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bairro</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
                            {...field}
                          >
                            <option value="">Escolhe o bairro</option>
                            {zoneGroups.map((group) => (
                              <optgroup key={group.city} label={group.city}>
                                {group.zones.map((z) => (
                                  <option key={z.id} value={z.id}>
                                    {z.name} · {formatCurrency(z.fee)}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                        {whatsapp && (
                          <p className="text-xs text-muted-foreground">
                            Teu bairro não está na lista?{" "}
                            <a
                              href={whatsappUrl(
                                whatsapp,
                                "Oi! Vocês entregam no meu bairro?",
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-primary underline underline-offset-2"
                            >
                              Chama a loja no WhatsApp
                            </a>
                          </p>
                        )}
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="deliveryAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rua e número</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Rua dos Andradas, 100"
                            autoComplete="street-address"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-6 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="deliveryComplement"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Complemento (opcional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Apto 201, fundos" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="deliveryReference"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Referência (opcional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Perto do mercado" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <dl className="space-y-1 rounded-2xl bg-secondary p-4 text-sm">
                    <div className="flex justify-between">
                      <dt>Subtotal</dt>
                      <dd>{formatCurrency(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Taxa de entrega{zone ? ` · ${zone.name}` : ""}</dt>
                      <dd>{zone ? formatCurrency(deliveryFee) : "—"}</dd>
                    </div>
                    <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                      <dt>Total</dt>
                      <dd>{formatCurrency(subtotal + deliveryFee)}</dd>
                    </div>
                  </dl>
                  {missing > 0 && (
                    <p
                      role="status"
                      className="rounded-2xl bg-amber-100 p-3 text-sm text-amber-900"
                    >
                      O pedido mínimo pra delivery é {formatCurrency(minimum)}.
                      Falta {formatCurrency(missing)} na sacola.
                    </p>
                  )}
                </>
              )}

              <DrawerFooter>
                <Button
                  type="submit"
                  className="rounded-full"
                  disabled={isLoading || missing > 0}
                >
                  {isLoading && <Loader2Icon className="animate-spin" />}
                  Finalizar
                </Button>
                <DrawerClose asChild>
                  <Button variant="outline" className="w-full rounded-full">
                    Cancelar
                  </Button>
                </DrawerClose>
              </DrawerFooter>
            </form>
          </Form>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default FinishOrderDialog;
