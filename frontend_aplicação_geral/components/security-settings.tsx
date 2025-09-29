"use client"

import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Loader2, RefreshCw } from "lucide-react"
import { useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const formSchema = z.object({
  apiKey: z.string().min(8, {
    message: "A chave de API deve ter pelo menos 8 caracteres.",
  }),
  ipWhitelist: z.string().optional(),
  sessionTimeout: z.coerce.number().min(1),
  enableRateLimit: z.boolean(),
  enableIpWhitelist: z.boolean(),
  enable2FA: z.boolean(),
})

export function SecuritySettings() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGeneratingKey, setIsGeneratingKey] = useState(false)
  const { toast } = useToast()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      apiKey: "api_key_12345678",
      ipWhitelist: "192.168.1.1, 10.0.0.1",
      sessionTimeout: 60,
      enableRateLimit: true,
      enableIpWhitelist: false,
      enable2FA: false,
    },
  })

  function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    // Simular envio
    setTimeout(() => {
      setIsSubmitting(false)
      toast({
        title: "Configurações salvas",
        description: "As configurações de segurança foram salvas com sucesso.",
      })
    }, 2000)
  }

  function generateApiKey() {
    setIsGeneratingKey(true)
    // Simular geração de chave
    setTimeout(() => {
      const newKey = `api_key_${Math.random().toString(36).substring(2, 10)}`
      form.setValue("apiKey", newKey)
      setIsGeneratingKey(false)
      toast({
        title: "Chave de API gerada",
        description: "Uma nova chave de API foi gerada com sucesso.",
      })
    }, 2000)
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="apiKey"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Chave de API</FormLabel>
              <div className="flex gap-2">
                <FormControl>
                  <Input {...field} readOnly />
                </FormControl>
                <Button type="button" variant="outline" onClick={generateApiKey} disabled={isGeneratingKey}>
                  {isGeneratingKey ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                </Button>
              </div>
              <FormDescription>Chave de API para autenticação nas requisições.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <FormField
            control={form.control}
            name="enableRateLimit"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Limite de Requisições</FormLabel>
                  <FormDescription>Limitar o número de requisições por IP.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="enableIpWhitelist"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Lista de IPs Permitidos</FormLabel>
                  <FormDescription>Restringir acesso apenas a IPs específicos.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="enable2FA"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Autenticação de Dois Fatores</FormLabel>
                  <FormDescription>Adicionar uma camada extra de segurança.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        {form.watch("enableIpWhitelist") && (
          <FormField
            control={form.control}
            name="ipWhitelist"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Lista de IPs</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="192.168.1.1, 10.0.0.1" />
                </FormControl>
                <FormDescription>Lista de IPs separados por vírgula.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="sessionTimeout"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tempo de Sessão (minutos)</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(Number.parseInt(value))}
                defaultValue={field.value.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tempo de sessão" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {[15, 30, 60, 120, 240, 480, 1440].map((minutes) => (
                    <SelectItem key={minutes} value={minutes.toString()}>
                      {minutes < 60 ? `${minutes} minutos` : `${minutes / 60} hora${minutes > 60 ? "s" : ""}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>Tempo até que a sessão expire por inatividade.</FormDescription>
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
