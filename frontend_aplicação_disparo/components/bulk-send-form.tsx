"use client"

import type React from "react"
import { useEffect } from "react"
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
import { AlertCircle, FileSpreadsheet, Loader2, Upload, CheckCircle } from "lucide-react"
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

interface Connection {
  id: string
  name: string
  status: string
}

export function BulkSendForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [fileSelected, setFileSelected] = useState<File | null>(null)
  const [connections, setConnections] = useState<Connection[]>([])
  const [loadingConnections, setLoadingConnections] = useState(true)
  const [sendResults, setSendResults] = useState<{
    total: number
    success: number
    failed: number
    estimatedTime: string
  } | null>(null)
  const { toast } = useToast()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      connection: "",
      interval: 3,
    },
  })

  const loadConnections = async () => {
    try {
      const response = await fetch("/api/connections")
      const data = await response.json()

      if (data.success) {
        setConnections(data.data || [])
      } else {
        toast({
          title: "Erro ao carregar conexões",
          description: "Não foi possível carregar as conexões disponíveis.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Erro ao carregar conexões:", error)
      toast({
        title: "Erro de conexão",
        description: "Verifique se o servidor está rodando.",
        variant: "destructive",
      })
    } finally {
      setLoadingConnections(false)
    }
  }

  useEffect(() => {
    loadConnections()
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFileSelected(file)
      form.setValue("file", file)
    }
  }

  const parseCSV = (csvText: string): string[] => {
    const lines = csvText.split("\n").filter((line) => line.trim())
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase())

    // Find phone column (could be 'phone', 'telefone', 'numero', etc.)
    const phoneColumnIndex = headers.findIndex(
      (header) =>
        header.includes("phone") ||
        header.includes("telefone") ||
        header.includes("numero") ||
        header.includes("celular"),
    )

    if (phoneColumnIndex === -1) {
      throw new Error('Coluna de telefone não encontrada. Use "phone", "telefone", "numero" ou "celular".')
    }

    const phones: string[] = []
    for (let i = 1; i < lines.length; i++) {
      const columns = lines[i].split(",")
      const phone = columns[phoneColumnIndex]?.trim()
      if (phone) {
        // Clean phone number (remove spaces, dashes, parentheses)
        const cleanPhone = phone.replace(/[\s\-$$$$]/g, "")
        if (cleanPhone) {
          phones.push(cleanPhone)
        }
      }
    }

    return phones
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    setProgress(0)
    setSendResults(null)

    try {
      // Parse CSV file
      const csvText = await values.file.text()
      const phoneNumbers = parseCSV(csvText)

      if (phoneNumbers.length === 0) {
        throw new Error("Nenhum número de telefone válido encontrado no arquivo CSV.")
      }

      // Send bulk message request
      const response = await fetch("/api/messages/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipients: phoneNumbers,
          body: values.message,
          connectionId: values.connection,
          interval: values.interval,
        }),
      })

      const result = await response.json()

      if (result.success) {
        // Show immediate success
        setSendResults({
          total: result.data.total,
          success: 0,
          failed: 0,
          estimatedTime: result.data.estimatedTime,
        })

        toast({
          title: "Envio em massa iniciado",
          description: `${result.data.total} mensagens foram agendadas para envio.`,
        })

        // Simulate progress based on estimated time
        const totalTime = Number.parseInt(result.data.estimatedTime) * 1000 // Convert to milliseconds
        const progressInterval = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 100) {
              clearInterval(progressInterval)
              setIsSubmitting(false)
              setSendResults((prevResults) =>
                prevResults
                  ? {
                      ...prevResults,
                      success: prevResults.total,
                    }
                  : null,
              )
              toast({
                title: "Envio em massa concluído",
                description: "Todas as mensagens foram processadas.",
              })
              form.reset()
              setFileSelected(null)
              return 100
            }
            return prev + 100 / (totalTime / 1000) // Progress per second
          })
        }, 1000)
      } else {
        throw new Error(result.error || "Erro desconhecido ao enviar mensagens")
      }
    } catch (error) {
      console.error("Erro no envio em massa:", error)
      setIsSubmitting(false)
      setProgress(0)

      toast({
        title: "Erro no envio",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive",
      })
    }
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
                      O arquivo deve conter uma coluna "phone", "telefone", "numero" ou "celular"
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
                Você pode usar variáveis como {"{nome}"} que serão substituídas pelos valores do CSV essa parte não está feita kkkk.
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
                      <SelectValue placeholder={loadingConnections ? "Carregando..." : "Selecione uma conexão"} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {connections.map((connection) => (
                      <SelectItem key={connection.id} value={connection.id}>
                        {connection.name} {connection.status === "connected" ? "✅" : "❌"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Selecione qual conexão será usada para enviar estas mensagens.
                  {connections.length > 0 && (
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={loadConnections}
                      className="p-0 h-auto ml-2"
                    >
                      Atualizar
                    </Button>
                  )}
                </FormDescription>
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

        {sendResults && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertTitle>Status do Envio</AlertTitle>
            <AlertDescription>
              <div className="space-y-1">
                <p>Total de mensagens: {sendResults.total}</p>
                <p>Tempo estimado: {sendResults.estimatedTime}</p>
                {sendResults.success > 0 && (
                  <p className="text-green-600">Enviadas com sucesso: {sendResults.success}</p>
                )}
                {sendResults.failed > 0 && <p className="text-red-600">Falharam: {sendResults.failed}</p>}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {isSubmitting && (
          <div className="space-y-2">
            <Progress value={progress} className="h-2 w-full" />
            <p className="text-xs text-center text-muted-foreground">
              Enviando mensagens... {Math.round(progress)}% concluído
            </p>
          </div>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting || !fileSelected || loadingConnections}>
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
