import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { EventsTimeline } from "@/components/events-timeline"
import { EventsFilter } from "@/components/events-filter"

export default function EventsPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Eventos</h1>
        <p className="text-muted-foreground">Visualize os eventos recebidos pelo webhook.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>Filtre os eventos por tipo ou data.</CardDescription>
        </CardHeader>
        <CardContent>
          <EventsFilter />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timeline de Eventos</CardTitle>
          <CardDescription>Eventos recebidos pelo webhook em ordem cronológica.</CardDescription>
        </CardHeader>
        <CardContent>
          <EventsTimeline />
        </CardContent>
      </Card>
    </div>
  )
}
