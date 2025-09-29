"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { QrCodeDialog } from "@/components/qr-code-dialog"
import { MoreVertical, RefreshCw } from "lucide-react"
import Image from "next/image"

// Dados de exemplo
const connectionsData = [
  {
    id: "1",
    name: "WhatsApp Principal",
    phone: "+5511987654321",
    status: "connected",
    lastConnection: "2023-05-10T14:30:00Z",
  },
  {
    id: "2",
    name: "WhatsApp Suporte",
    phone: "+5511912345678",
    status: "disconnected",
    lastConnection: "2023-05-09T10:15:00Z",
  },
  {
    id: "3",
    name: "WhatsApp Marketing",
    phone: "+5511998765432",
    status: "connecting",
    lastConnection: null,
  },
]

export function ConnectionsList() {
  const [connections, setConnections] = useState(connectionsData)

  const handleDelete = (id: string) => {
    setConnections(connections.filter((conn) => conn.id !== id))
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "connected":
        return <Badge className="bg-green-500">Conectado</Badge>
      case "disconnected":
        return (
          <Badge variant="outline" className="border-destructive text-destructive">
            Desconectado
          </Badge>
        )
      case "connecting":
        return (
          <Badge variant="outline" className="border-yellow-500 text-yellow-500">
            Conectando
          </Badge>
        )
      default:
        return null
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {connections.map((connection) => (
        <Card key={connection.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{connection.name}</CardTitle>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>Editar</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDelete(connection.id)}>Excluir</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <CardDescription>{connection.phone}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="relative h-10 w-10 overflow-hidden rounded-full">
                  <Image
                    src={`https://avatar.vercel.sh/${connection.id}`}
                    alt={connection.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">{getStatusBadge(connection.status)}</div>
                  {connection.lastConnection && (
                    <div className="text-xs text-muted-foreground">
                      Última conexão: {new Date(connection.lastConnection).toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            {connection.status === "disconnected" || connection.status === "connecting" ? (
              <QrCodeDialog connectionId={connection.id}>
                <Button variant="outline">Conectar</Button>
              </QrCodeDialog>
            ) : (
              <Button variant="outline" className="text-destructive">
                Desconectar
              </Button>
            )}
            <Button variant="ghost" size="icon">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
