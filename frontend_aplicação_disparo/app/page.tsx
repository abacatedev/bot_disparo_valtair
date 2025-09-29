import { BulkSendForm } from "@/components/bulk-send-form"
import { Toaster } from "@/components/ui/toaster"

export default function Home() {
  return (
    <main className="container mx-auto py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">WhatsApp - Disparo em Massa</h1>
          <p className="text-muted-foreground">Envie mensagens em massa para múltiplos contatos via WhatsApp</p>
        </div>

        <div className="bg-card border rounded-lg p-6">
          <BulkSendForm />
        </div>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>
            Certifique-se de que o servidor WhatsApp API está rodando em{" "}
            <code className="bg-muted px-1 py-0.5 rounded">localhost:3000</code>
          </p>
        </div>
      </div>

      <Toaster />
    </main>
  )
}
