import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ConnectionsList } from "@/components/connections-list"
import { NewConnectionDialog } from "@/components/new-connection-dialog"

export default function ConnectionsPage() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Conexões</h1>
          <p className="text-muted-foreground">Gerencie suas conexões do WhatsApp.</p>
        </div>
        <NewConnectionDialog>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Nova Conexão
          </Button>
        </NewConnectionDialog>
      </div>

      <ConnectionsList />
    </div>
  )
}
