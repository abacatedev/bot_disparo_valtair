"use client"
import { Progress } from "@/components/ui/progress"

const statuses = [
  { name: "Pendente", value: 15, color: "bg-yellow-500" },
  { name: "Enviado", value: 25, color: "bg-blue-500" },
  { name: "Entregue", value: 35, color: "bg-primary" },
  { name: "Lido", value: 20, color: "bg-green-500" },
  { name: "Falha", value: 5, color: "bg-destructive" },
]

export function MessageStatus() {
  return (
    <div className="space-y-4">
      {statuses.map((status) => (
        <div key={status.name} className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className={`h-3 w-3 rounded-full ${status.color}`}></div>
              <span>{status.name}</span>
            </div>
            <span className="font-medium">{status.value}%</span>
          </div>
          <Progress value={status.value} className={status.color} />
        </div>
      ))}
    </div>
  )
}
