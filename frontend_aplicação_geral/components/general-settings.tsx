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

const formSchema = z.object({
  appName: z.string().min(2, {
    message: "O nome da aplicação deve ter pelo menos 2 caracteres.",
  }),
  messageLimit: z.coerce.number().min(1, {
    message: "O limite deve ser pelo menos 1.",
  }),
  enableNotifications: z.boolean(),
  enableLogs: z.boolean(),
})

export function GeneralSettings() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      appName: "WhatsApp API Dashboard",
      messageLimit: 100,
      enableNotifications: true,
      enableLogs: true,
    },
  })

  function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    // Simular envio
    setTimeout(() => {
      setIsSubmitting(false)
      toast({
        title: "Configurações salvas",
        description: "As configurações gerais foram salvas com sucesso.",
      })
    }, 2000)
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="appName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nome da Aplicação</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormDescription>Este nome será exibido no cabeçalho e no título da página.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="messageLimit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Limite de Mensagens por Minuto</FormLabel>
              <FormControl>
                <Input type="number" {...field} />
              </FormControl>
              <FormDescription>Defina o número máximo de mensagens que podem ser enviadas por minuto.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <FormField
            control={form.control}
            name="enableNotifications"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Notificações</FormLabel>
                  <FormDescription>Receba notificações sobre eventos importantes.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="enableLogs"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Logs Detalhados</FormLabel>
                  <FormDescription>Armazene logs detalhados de todas as operações.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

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
