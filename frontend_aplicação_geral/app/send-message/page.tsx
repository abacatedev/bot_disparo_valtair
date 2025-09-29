import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SendMessageForm } from "@/components/send-message-form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RecentMessages } from "@/components/recent-messages"

export default function SendMessagePage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Enviar Mensagem</h1>
        <p className="text-muted-foreground">Envie mensagens individuais para contatos do WhatsApp.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Nova Mensagem</CardTitle>
            <CardDescription>Preencha os campos abaixo para enviar uma mensagem.</CardDescription>
          </CardHeader>
          <CardContent>
            <SendMessageForm />
          </CardContent>
        </Card>

        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Mensagens Recentes</CardTitle>
            <CardDescription>Últimas mensagens enviadas</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="mb-4">
                <TabsTrigger value="all">Todas</TabsTrigger>
                <TabsTrigger value="sent">Enviadas</TabsTrigger>
                <TabsTrigger value="failed">Falhas</TabsTrigger>
              </TabsList>
              <TabsContent value="all">
                <RecentMessages />
              </TabsContent>
              <TabsContent value="sent">
                <div className="flex h-40 items-center justify-center rounded-md border">
                  <p className="text-sm text-muted-foreground">Nenhuma mensagem enviada recentemente</p>
                </div>
              </TabsContent>
              <TabsContent value="failed">
                <div className="flex h-40 items-center justify-center rounded-md border">
                  <p className="text-sm text-muted-foreground">Nenhuma mensagem com falha recentemente</p>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
