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
import { formatPesos, parseMoney, toPesos } from "@/helpers/payment";
import { DEMO_TEST_CARD } from "@/lib/demo";
import { generateTestPhone, normalizePhone, whatsappUrl } from "@/lib/phone";
import { cn } from "@/lib/utils";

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
      // Only on screen for delivery (and cash), so they may be missing.
      paymentMethod: z.enum(["ONLINE", "CASH", "CARD_ON_DELIVERY"]).optional(),
      cashCurrency: z.enum(["BRL", "UYU"]).optional(),
      changeFor: z.string().trim().max(12).optional(),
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
      if (
        value.paymentMethod === "CASH" &&
        value.changeFor &&
        parseMoney(value.changeFor) === null
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["changeFor"],
          message: "Coloca só o valor, tipo 50 ou 100.",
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
  const {
    consumptionMethod,
    isDelivery,
    zones,
    minimum,
    whatsapp,
    acceptsCash,
    acceptsCard,
    pesoRate,
  } = useDelivery();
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
      paymentMethod: "ONLINE",
      cashCurrency: "BRL",
      changeFor: "",
    },
    shouldUnregister: true,
  });

  const zoneGroups = useMemo(() => groupZonesByCity(zones), [zones]);
  const zone = zones.find((z) => z.id === form.watch("deliveryZoneId"));
  const deliveryFee = isDelivery && zone ? zone.fee : 0;
  const missing = isDelivery ? missingForMinimum(subtotal, minimum) : 0;
  const total = subtotal + deliveryFee;
  const paymentMethod = (isDelivery && form.watch("paymentMethod")) || "ONLINE";
  const cashCurrency = form.watch("cashCurrency") ?? "BRL";
  const totalInPesos = pesoRate ? toPesos(total, pesoRate) : null;
  const paymentOptions = [
    { value: "ONLINE", label: "Pagar agora", hint: "Pix ou cartão, online" },
    ...(acceptsCash
      ? [{ value: "CASH", label: "Dinheiro", hint: "Na entrega" }]
      : []),
    ...(acceptsCard
      ? [{ value: "CARD_ON_DELIVERY", label: "Maquininha", hint: "Na entrega" }]
      : []),
  ] as const;

  const onSubmit = async (data: FormSchema) => {
    const changeFor =
      paymentMethod === "CASH" && data.changeFor
        ? parseMoney(data.changeFor)
        : null;
    const due = cashCurrency === "UYU" && totalInPesos ? totalInPesos : total;
    if (changeFor !== null && changeFor < due) {
      form.setError("changeFor", {
        message: "Tem que ser mais que o total do pedido.",
      });
      return;
    }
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
        payment: {
          method: paymentMethod,
          currency: paymentMethod === "CASH" ? cashCurrency : undefined,
          changeFor: changeFor ?? undefined,
        },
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
      // Paid to the courier: the order is already in the kitchen.
      if (order.payOnDelivery) {
        window.location.assign(`/${slug}/orders?checkout=success`);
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
                      <dd>{formatCurrency(total)}</dd>
                    </div>
                    {totalInPesos !== null && zone && (
                      <p className="text-right text-xs text-muted-foreground">
                        ou {formatPesos(totalInPesos)} em dinheiro
                      </p>
                    )}
                  </dl>

                  <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Como tu vai pagar?</FormLabel>
                        <div
                          role="radiogroup"
                          aria-label="Como tu vai pagar?"
                          className="grid grid-cols-3 gap-2"
                        >
                          {paymentOptions.map((option) => (
                            <label
                              key={option.value}
                              className={cn(
                                "flex cursor-pointer flex-col items-center gap-0.5 rounded-xl border-2 border-border bg-background p-2 text-center text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                                field.value === option.value &&
                                  "border-primary bg-secondary",
                              )}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                name={field.name}
                                value={option.value}
                                checked={field.value === option.value}
                                onChange={() => field.onChange(option.value)}
                              />
                              <span className="font-semibold">
                                {option.label}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {option.hint}
                              </span>
                            </label>
                          ))}
                        </div>
                      </FormItem>
                    )}
                  />

                  {paymentMethod === "CASH" && (
                    <div className="space-y-4 rounded-2xl border-2 border-dashed border-border p-4">
                      {pesoRate !== null && (
                        <FormField
                          control={form.control}
                          name="cashCurrency"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Em qual moeda?</FormLabel>
                              <div
                                role="radiogroup"
                                aria-label="Em qual moeda?"
                                className="grid grid-cols-2 gap-2"
                              >
                                {(
                                  [
                                    ["BRL", "Reais", formatCurrency(total)],
                                    [
                                      "UYU",
                                      "Pesos",
                                      formatPesos(totalInPesos ?? 0),
                                    ],
                                  ] as const
                                ).map(([value, label, amount]) => (
                                  <label
                                    key={value}
                                    className={cn(
                                      "flex cursor-pointer items-center justify-between rounded-xl border-2 border-border bg-background px-3 py-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                                      field.value === value &&
                                        "border-primary bg-secondary",
                                    )}
                                  >
                                    <input
                                      type="radio"
                                      className="sr-only"
                                      name={field.name}
                                      value={value}
                                      checked={field.value === value}
                                      onChange={() => field.onChange(value)}
                                    />
                                    <span className="font-semibold">
                                      {label}
                                    </span>
                                    <span>{amount}</span>
                                  </label>
                                ))}
                              </div>
                            </FormItem>
                          )}
                        />
                      )}
                      <FormField
                        control={form.control}
                        name="changeFor"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Troco pra quanto? (opcional)</FormLabel>
                            <FormControl>
                              <Input
                                inputMode="decimal"
                                placeholder={
                                  cashCurrency === "UYU" ? "$U 500" : "R$ 50"
                                }
                                {...field}
                              />
                            </FormControl>
                            <p className="text-xs text-muted-foreground">
                              Deixa em branco se vai pagar o valor certinho.
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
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
