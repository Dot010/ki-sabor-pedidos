"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ScrollTextIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import PhoneInput, { checkPhone, phoneFields } from "@/components/phone-input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { normalizePhone } from "@/lib/phone";

import { identifyCustomer } from "../actions/customer";

const formSchema = z.object(phoneFields).superRefine(checkPhone);

type FormSchema = z.infer<typeof formSchema>;

interface PhoneFormProps {
  slug: string;
}

const PhoneForm = ({ slug }: PhoneFormProps) => {
  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: { phoneCountry: "BR", phone: "" },
  });
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const onSubmit = (data: FormSchema) => {
    startTransition(async () => {
      const result = await identifyCustomer(
        normalizePhone(data.phoneCountry, data.phone) ?? "",
      );
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
            <ScrollTextIcon />
          </span>
          <h1 className="text-2xl font-extrabold">Meus pedidos</h1>
          <p className="text-sm text-muted-foreground">
            Digita o WhatsApp que tu usou no pedido pra acompanhar o andamento.
          </p>
        </div>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>WhatsApp</FormLabel>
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
            <Button
              type="submit"
              size="lg"
              className="rounded-full"
              disabled={isPending}
            >
              Ver pedidos
            </Button>
            <Button asChild variant="ghost" className="rounded-full">
              <Link href={`/${slug}`}>Voltar ao início</Link>
            </Button>
          </form>
        </Form>
      </div>
    </main>
  );
};

export default PhoneForm;
