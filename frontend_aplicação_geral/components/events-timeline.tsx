"use client"

import { Badge } from "@/components/ui/badge"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Bell, Check, CheckCheck, MessageSquare, Phone, QrCode, X } from "lucide-react"
import { useState } from "react"

// Dados de exemplo
const eventsData = Array.from({ length: 50 }).map((_, i) => {
  const types = ["message", "status", "connection", "qrcode"]
  const type = types[Math.floor(Math.random() * types.length)]

  let icon, title, description, badge

  switch (type) {
    case "message":
      icon = <MessageSquare className="h-5 w-5 text-blue-500" />
      title = "Nova mensagem"
      description = `Mensagem recebida de +55119${Math.floor(10000000 + Math.random() * 90000000)}`
      badge = <Badge className="bg-blue-500">Mensagem</Badge>
      break
    case "status":
      const statuses = ["SENT", "DELIVERED", "READ", "FAILED"]
      const status = statuses[Math.floor(Math.random() * statuses.length)]

      switch (status) {
        case "SENT":
          icon = <Check className="h-5 w-5 text-gray-500" />
          title = "Status atualizado: Enviado"
          badge = (
            <Badge variant="outline" className="bg-gray-500/10 text-gray-500 border-gray-500/20">
              Enviado
            </Badge>
          )
          break
        case "DELIVERED":
          icon = <Check className="h-5 w-5 text-primary" />
          title = "Status atualizado: Entregue"
          badge = (
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
              Entregue
            </Badge>
          )
          break
        case "READ":
          icon = <CheckCheck className="h-5 w-5 text-blue-500" />
          title = "Status atualizado: Lido"
          badge = (
            <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
              Lido
            </Badge>
          )
          break
        case "FAILED":
          icon = <X className="h-5 w-5 text-destructive" />
          title = "Status atualizado: Falha"
          badge = (
            <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
              Falha
            </Badge>
          )
          break
      }

      description = `Status da mensagem ID: msg-${Math.floor(1000 + Math.random() * 9000)} atualizado`
      break
    case "connection":
      const connectionStatuses = ["connected", "disconnected"]
      const connectionStatus = connectionStatuses[Math.floor(Math.random() * connectionStatuses.length)]

      if (connectionStatus === "connected") {
        icon = <Phone className="h-5 w-5 text-green-500" />
        title = "Conexão estabelecida"
        badge = <Badge className="bg-green-500">Conexão</Badge>
      } else {
        icon = <Phone className="h-5 w-5 text-destructive" />
        title = "Conexão perdida"
        badge = (
          <Badge variant="outline" className="border-destructive text-destructive">
            Conexão
          </Badge>
        )
      }

      description = `Conexão ${Math.floor(1 + Math.random() * 3)} ${connectionStatus === "connected" ? "conectada" : "desconectada"}`
      break
    case "qrcode":
      icon = <QrCode className="h-5 w-5 text-yellow-500" />
      title = "QR Code gerado"
      description = `Novo QR Code gerado para a conexão ${Math.floor(1 + Math.random() * 3)}`
      badge = (
        <Badge variant="outline" className="border-yellow-500 text-yellow-500">
          QR Code
        </Badge>
      )
      break
  }

  return {
    id: `event-${i + 1}`,
    type,
    icon,
    title,
    description,
    badge,
    timestamp: new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)).toISOString(),
  }
})

// Ordenar eventos por data (mais recentes primeiro)
const sortedEvents = [...eventsData].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

export function EventsTimeline() {
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const totalPages = Math.ceil(sortedEvents.length / itemsPerPage)
  const currentEvents = sortedEvents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  return (
    <div className="space-y-4">
      <div className="space-y-8">
        {currentEvents.map((event, index) => (
          <div key={event.id} className="relative pl-8">
            {/* Linha vertical */}
            {index !== currentEvents.length - 1 && (
              <div className="absolute left-[19px] top-[28px] h-[calc(100%-28px)] w-[2px] bg-border" />
            )}

            {/* Ícone */}
            <div className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border bg-background">
              {event.icon}
            </div>

            {/* Conteúdo */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium leading-none">{event.title}</h3>
                {event.badge}
              </div>
              <div className="text-sm text-muted-foreground">{event.description}</div>
              <div className="text-xs text-muted-foreground">{new Date(event.timestamp).toLocaleString()}</div>
            </div>
          </div>
        ))}

        {currentEvents.length === 0 && (
          <div className="flex h-40 items-center justify-center rounded-md border">
            <div className="flex flex-col items-center gap-2 text-center">
              <Bell className="h-8 w-8 text-muted-foreground" />
              <div className="text-sm text-muted-foreground">Nenhum evento encontrado</div>
            </div>
          </div>
        )}
      </div>

      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              onClick={(e) => {
                e.preventDefault()
                if (currentPage > 1) setCurrentPage(currentPage - 1)
              }}
              className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
            />
          </PaginationItem>

          {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
            let pageNumber

            if (totalPages <= 5) {
              pageNumber = i + 1
            } else if (currentPage <= 3) {
              pageNumber = i + 1
            } else if (currentPage >= totalPages - 2) {
              pageNumber = totalPages - 4 + i
            } else {
              pageNumber = currentPage - 2 + i
            }

            return (
              <PaginationItem key={i}>
                <PaginationLink
                  href="#"
                  onClick={(e) => {
                    e.preventDefault()
                    setCurrentPage(pageNumber)
                  }}
                  isActive={currentPage === pageNumber}
                >
                  {pageNumber}
                </PaginationLink>
              </PaginationItem>
            )
          })}

          <PaginationItem>
            <PaginationNext
              href="#"
              onClick={(e) => {
                e.preventDefault()
                if (currentPage < totalPages) setCurrentPage(currentPage + 1)
              }}
              className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
