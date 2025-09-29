"use client"

import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Check, CheckCheck, Clock, X } from "lucide-react"

const messages = [
  {
    id: "1",
    phone: "+5511987654321",
    message: "Olá, tudo bem? Gostaria de confirmar seu agendamento para amanhã às 14h.",
    status: "READ",
    timestamp: "2023-05-10T14:30:00Z",
  },
  {
    id: "2",
    phone: "+5511912345678",
    message: "Seu pedido #12345 foi confirmado e está em preparação.",
    status: "DELIVERED",
    timestamp: "2023-05-10T13:45:00Z",
  },
  {
    id: "3",
    phone: "+5511998765432",
    message: "Aproveite 20% de desconto em toda a loja até domingo!",
    status: "SENT",
    timestamp: "2023-05-10T12:15:00Z",
  },
  {
    id: "4",
    phone: "+5511987651234",
    message: "Sua fatura de maio está disponível para pagamento.",
    status: "PENDING",
    timestamp: "2023-05-10T11:30:00Z",
  },
  {
    id: "5",
    phone: "+5511999887766",
    message: "Não foi possível entregar sua mensagem. Número inválido.",
    status: "FAILED",
    timestamp: "2023-05-10T10:45:00Z",
  },
]

function getStatusIcon(status: string) {
  switch (status) {
    case "READ":
      return <CheckCheck className="h-4 w-4 text-blue-500" />
    case "DELIVERED":
      return <Check className="h-4 w-4 text-primary" />
    case "SENT":
      return <Check className="h-4 w-4 text-gray-500" />
    case "PENDING":
      return <Clock className="h-4 w-4 text-yellow-500" />
    case "FAILED":
      return <X className="h-4 w-4 text-destructive" />
    default:
      return null
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case "READ":
      return (
        <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
          Lido
        </Badge>
      )
    case "DELIVERED":
      return (
        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
          Entregue
        </Badge>
      )
    case "SENT":
      return (
        <Badge variant="outline" className="bg-gray-500/10 text-gray-500 border-gray-500/20">
          Enviado
        </Badge>
      )
    case "PENDING":
      return (
        <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
          Pendente
        </Badge>
      )
    case "FAILED":
      return (
        <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
          Falha
        </Badge>
      )
    default:
      return null
  }
}

export function RecentMessages() {
  return (
    <div className="space-y-4">
      {messages.map((message) => (
        <div key={message.id} className="flex items-start gap-4 rounded-lg border p-3">
          <Avatar className="h-9 w-9">
            <AvatarImage src={`https://avatar.vercel.sh/${message.phone}`} alt={message.phone} />
            <AvatarFallback>{message.phone.slice(-2)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium leading-none">{message.phone}</span>
              {getStatusBadge(message.status)}
            </div>
            <div className="text-sm text-muted-foreground line-clamp-1">{message.message}</div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{new Date(message.timestamp).toLocaleString()}</span>
              {getStatusIcon(message.status)}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
