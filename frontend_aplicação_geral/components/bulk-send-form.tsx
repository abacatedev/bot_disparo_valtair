"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { AlertCircle, FileSpreadsheet, Loader2, Upload } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"

const formSchema = z.object({
  file: z.instanceof(File, {
    message: "Por favor, selecione um arquivo CSV.",
  }),
  message: z.string().min(1, {
    message: "A mensagem não pode estar vazia.",
  }),
  connection: z.string({
    required_error: "Selecione uma conexão.",
  }),
  interval: z.number().min(1).max(10),
})

// Dados de exemplo
const connections = [
  { id: "1", name: "WhatsApp Principal" },
  { id: "2", name: "WhatsApp Suporte" },
  { id: "3", name: "WhatsApp Marketing" },
]

export function BulkSendForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [fileSelected, setFileSelected] = useState<File | null>(null)
  const { toast } = useToast()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      connection: "",
      interval: 3,
    },
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFileSelected(file)
      form.setValue("file", file)
    }
  }

  function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    setProgress(0)

    // Simular progresso
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval)
          setIsSubmitting(false)
          toast({
            title: "Envio em massa concluído",
            description: "Todas as mensagens foram enviadas com sucesso.",
          })
          form.reset()
          setFileSelected(null)
          return 0
        }
        return prev + 10
      })
    }, 500)
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="file"
          render={({ field: { value, onChange, ...field } }) => (
            <FormItem>
              <FormLabel>Arquivo CSV</FormLabel>
              <FormControl>
                <div className="flex flex-col items-center gap-4 rounded-md border border-dashed p-6">
                  <FileSpreadsheet className="h-10 w-10 text-muted-foreground" />
                  <div className="flex flex-col items-center gap-1 text-center">
                    <p className="text-sm font-medium">
                      {fileSelected ? fileSelected.name : "Arraste e solte seu arquivo CSV aqui"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      O arquivo deve conter uma coluna "phone" com os números de telefone
                    </p>
                  </div>
                  <Input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    id="csv-upload"
                    onChange={handleFileChange}
                    {...field}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById("csv-upload")?.click()}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Selecionar Arquivo
                  </Button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {fileSelected && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Arquivo selecionado</AlertTitle>
            <AlertDescription>
              {fileSelected.name} ({(fileSelected.size / 1024).toFixed(2)} KB)
            </AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mensagem</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Digite sua mensagem aqui... Use {nome} para personalizar a mensagem."
                  className="min-h-[120px]"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Você pode usar variáveis como {"{nome}"} que serão substituídas pelos valores do CSV.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="connection"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Conexão</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma conexão" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {connections.map((connection) => (
                      <SelectItem key={connection.id} value={connection.id}>
                        {connection.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>Selecione qual conexão será usada para enviar estas mensagens.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="interval"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Intervalo entre mensagens (segundos)</FormLabel>
                <FormControl>
                  <div className="space-y-2">
                    <Slider
                      min={1}
                      max={10}
                      step={1}
                      defaultValue={[field.value]}
                      onValueChange={(value) => field.onChange(value[0])}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>1s</span>
                      <span>{field.value}s</span>
                      <span>10s</span>
                    </div>
                  </div>
                </FormControl>
                <FormDescription>
                  Defina o intervalo entre o envio de cada mensagem para evitar bloqueios.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {isSubmitting && (
          <div className="space-y-2">
            <Progress value={progress} className="h-2 w-full" />
            <p className="text-xs text-center text-muted-foreground">Enviando mensagens... {progress}% concluído</p>
          </div>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting || !fileSelected}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Iniciar Envio em Massa
            </>
          )}
        </Button>
      </form>
    </Form>
  )
}
