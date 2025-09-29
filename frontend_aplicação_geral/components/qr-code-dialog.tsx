"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Loader2 } from "lucide-react"
import Image from "next/image"

interface QrCodeDialogProps {
  children: React.ReactNode
  connectionId: string
}

export function QrCodeDialog({ children, connectionId }: QrCodeDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Simular carregamento do QR code
  const handleOpen = (open: boolean) => {
    setIsOpen(open)
    if (open) {
      setIsLoading(true)
      setTimeout(() => {
        setIsLoading(false)
      }, 2000)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Conectar WhatsApp</DialogTitle>
          <DialogDescription>Escaneie o QR code com seu WhatsApp para conectar.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-center p-4">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Gerando QR code...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="relative h-64 w-64 overflow-hidden rounded-lg border">
                <Image
                  src="/qr-code.png"
                  alt="QR Code"
                  width={256}
                  height={256}
                  className="object-cover"
                />
              </div>
              <p className="text-sm text-muted-foreground">O QR code expira em 60 segundos</p>
            </div>
          )}
        </div>
        <DialogFooter className="flex flex-row items-center justify-between sm:justify-between">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="outline"
            disabled={isLoading}
            onClick={() => {
              setIsLoading(true)
              setTimeout(() => {
                setIsLoading(false)
              }, 2000)
            }}
          >
            Atualizar QR Code
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
