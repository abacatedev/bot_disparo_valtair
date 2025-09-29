"use client"

import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Loader2 } from "lucide-react"
import { useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const formSchema = z.object({
  webhookUrl: z.string().url({
    message: "Por favor, insira uma URL válida.",
  }),
  secretToken: z.string().min(8, {
    message: "O token secreto deve ter pelo menos 8 caracteres.",
  }),
  eventTypes: z.array(z.string()).min(1, {
    message: "Selecione pelo menos um tipo de evento.",
  }),
  retryCount: z.coerce.number().min(0).max(10),
  enableWebhook: z.boolean(),
})

export function WebhookSettings() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      webhookUrl: "https://example.com/webhook",
      secretToken: "your-secret-token",
      eventTypes: ["message", "status", "connection"],
      retryCount: 3,
      enableWebhook: true,
    },
  })

  function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    // Simular envio
    setTimeout(() => {
      setIsSubmitting(false)
      toast({
        title: "Configurações salvas",
        description: "As configurações de webhook foram salvas com sucesso.",
      })
    }, 2000)
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="enableWebhook"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Ativar Webhook</FormLabel>
                <FormDescription>Ative ou desative o envio de eventos para o webhook.</FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="webhookUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL do Webhook</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormDescription>URL para onde os eventos serão enviados.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="secretToken"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Token Secreto</FormLabel>
              <FormControl>
                <Input type="password" {...field} />
              </FormControl>
              <FormDescription>Token usado para verificar a autenticidade dos eventos.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="eventTypes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipos de Eventos</FormLabel>
              <FormControl>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {["message", "status", "connection", "qrcode"].map((type) => {
                      const isSelected = field.value.includes(type)
                      return (
                        <Button
                          key={type}
                          type="button"
                          variant={isSelected ? "default" : "outline"}
                          onClick={() => {
                            if (isSelected) {
                              field.onChange(field.value.filter((t) => t !== type))
                            } else {
                              field.onChange([...field.value, type])
                            }
                          }}
                          className="capitalize"
                        >
                          {type}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              </FormControl>
              <FormDescription>Selecione os tipos de eventos que serão enviados para o webhook.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="retryCount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tentativas de Reenvio</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(Number.parseInt(value))}
                defaultValue={field.value.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o número de tentativas" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {[0, 1, 2, 3, 4, 5, 10].map((count) => (
                    <SelectItem key={count} value={count.toString()}>
                      {count === 0 ? "Sem tentativas" : `${count} tentativa${count > 1 ? "s" : ""}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>Número de tentativas de reenvio em caso de falha.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : (
            "Salvar Configurações"
          )}
        </Button>
      </form>
    </Form>
  )
}
