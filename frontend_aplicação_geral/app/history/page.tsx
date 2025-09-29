import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { MessagesTable } from "@/components/messages-table"
import { MessagesFilter } from "@/components/messages-filter"

export default function HistoryPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Histórico de Mensagens</h1>
        <p className="text-muted-foreground">Visualize e gerencie todas as mensagens enviadas.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>Filtre as mensagens por data, status ou conexão.</CardDescription>
        </CardHeader>
        <CardContent>
          <MessagesFilter />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mensagens</CardTitle>
          <CardDescription>Lista de todas as mensagens enviadas.</CardDescription>
        </CardHeader>
        <CardContent>
          <MessagesTable />
        </CardContent>
      </Card>
    </div>
  )
}
