import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BulkSendForm } from "@/components/bulk-send-form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function BulkSendPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Envio em Massa</h1>
        <p className="text-muted-foreground">Está imnplementado em um front separado que te enviei.</p>
      </div>

    </div>
  )
}
