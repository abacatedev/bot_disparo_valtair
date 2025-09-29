"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Check, CheckCheck, Clock, Copy, MoreHorizontal, RefreshCw, X } from "lucide-react"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { useToast } from "@/components/ui/use-toast"

// Dados de exemplo
const messagesData = Array.from({ length: 50 }).map((_, i) => ({
  id: `msg-${i + 1}`,
  phone: `+55119${Math.floor(10000000 + Math.random() * 90000000)}`,
  message: `Mensagem de teste ${i + 1}. Esta é uma mensagem de exemplo para demonstração.`,
  status: ["PENDING", "SENT", "DELIVERED", "READ", "FAILED"][Math.floor(Math.random() * 5)],
  connection: ["WhatsApp Principal", "WhatsApp Suporte", "WhatsApp Marketing"][Math.floor(Math.random() * 3)],
  timestamp: new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)).toISOString(),
}))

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

export function MessagesTable() {
  const [currentPage, setCurrentPage] = useState(1)
  const [messages, setMessages] = useState(messagesData)
  const { toast } = useToast()

  const itemsPerPage = 10
  const totalPages = Math.ceil(messages.length / itemsPerPage)
  const currentMessages = messages.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      description: "Copiado para a área de transferência",
    })
  }

  const resendMessage = (id: string) => {
    toast({
      title: "Reenviando mensagem",
      description: `Mensagem ${id} está sendo reenviada.`,
    })
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data/Hora</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead className="hidden md:table-cell">Mensagem</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden md:table-cell">Conexão</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentMessages.map((message) => (
              <TableRow key={message.id}>
                <TableCell className="font-medium">{new Date(message.timestamp).toLocaleString()}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {message.phone}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => copyToClipboard(message.phone)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <span className="line-clamp-1">{message.message}</span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(message.status)}
                    {getStatusBadge(message.status)}
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{message.connection}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => copyToClipboard(message.message)}>
                        <Copy className="mr-2 h-4 w-4" />
                        Copiar mensagem
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => resendMessage(message.id)}>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Reenviar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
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

          {totalPages > 5 && currentPage < totalPages - 2 && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}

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
