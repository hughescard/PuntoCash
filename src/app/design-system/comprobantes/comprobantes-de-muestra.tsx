"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import type { OperationRecord } from "@/features/operations/operations-history";
import { comprobanteDeOperacion, type DatosDeSede } from "@/app/worker/(app)/_comprobante/comprobante";
import { ComprobanteTermico } from "@/app/worker/(app)/_comprobante/comprobante-termico";

const SEDE: DatosDeSede = {
  nombre: "PuntoCash Vedado",
  direccion: "Calle 23 esq. a L, Vedado",
  localidad: "Plaza de la Revolución, La Habana",
  telefono: "+53 7 838 1234",
};

const CLIENTE = {
  nombre: "Juan Carlos Pérez García",
  documentType: "CI" as const,
  documentNumber: "85010112345",
  telefono: "+53 5 234 5678",
  nacionalidad: "Cubana",
};

const COMUN = {
  fechaHora: "2026-12-25T13:40:00-05:00",
  estado: "Completada" as const,
  worker: "Raúl Ortega",
  caja: "Caja 03",
  cliente: CLIENTE,
};

const MUESTRAS: { titulo: string; nota: string; op: OperationRecord }[] = [
  {
    titulo: "Cambio de moneda",
    nota: "Con redondeo a favor de la casa.",
    op: {
      ...COMUN,
      codigo: "PC-261225-000012",
      servicio: "Cambio de moneda",
      amount: {
        kind: "exchange",
        source: { amount: 100, currency: "USD" },
        destination: { amount: 39_000, currency: "CUP" },
        appliedRate: 390,
      },
      liquidacion: { aFavorDeLaCasa: [{ currency: "CUP", importe: 0.5, motivo: "redondeo" }] },
    },
  },
  {
    titulo: "Cobro de remesa",
    nota: "Parte pagada en CUP por falta de billetes de USD.",
    op: {
      ...COMUN,
      codigo: "PC-261225-000013",
      servicio: "Remesa",
      cliente: { ...CLIENTE, nombre: "María Pérez García" },
      amount: { kind: "single", money: { amount: 500, currency: "USD" } },
      liquidacion: { enCup: { importe: 7_800, equivale: { currency: "USD", importe: 20 } } },
      remittance: {
        serviceId: "srv-rem-001",
        code: "RM-7X82-9KLM",
        reference: "REF-REM-500",
        beneficiaryName: "María Pérez García",
        beneficiaryIdentification: "85010112345",
        deliveryMethod: "pickup",
        payoutAmount: 500,
        payoutCurrency: "USD",
        externalStatus: "COMPLETED",
      },
    },
  },
  {
    titulo: "Envío de giro",
    nota: "Con tarifa por tramo y vuelto.",
    op: {
      ...COMUN,
      codigo: "PC-261225-000014",
      servicio: "Giros",
      amount: { kind: "single", money: { amount: 306, currency: "USD" } },
      liquidacion: { vuelto: { currency: "USD", importe: 14 } },
      transfer: {
        transferAction: "send",
        code: "TR-4K7Q-2MZP",
        receiverName: "Ana Lucía Torres Fernández",
        receiverIdentification: "91030312345",
        deliveryMethod: "pickup",
        senderCurrency: "USD",
        deliveryAmount: 300,
        tarifa: { forma: "llegar", tramo: { desde: 100, incluido: false, hasta: 500 }, fijo: 1, porcentaje: 2, cobrada: 6, total: 306 },
      },
    },
  },
  {
    titulo: "Cobro de giro",
    nota: "Sin liquidación: lo que se debía es lo que se entregó.",
    op: {
      ...COMUN,
      codigo: "PC-261225-000015",
      servicio: "Giros",
      cliente: { ...CLIENTE, nombre: "Luis Díaz Hernández", documentNumber: "89020212345" },
      amount: { kind: "single", money: { amount: 12_000, currency: "CUP" } },
      transfer: {
        transferAction: "payout",
        code: "TR-9Z10-ABCD",
        receiverName: "Luis Díaz Hernández",
        receiverIdentification: "89020212345",
        deliveryMethod: "pickup",
        senderCurrency: "CUP",
        deliveryAmount: 12_000,
      },
    },
  },
];

export function ComprobantesDeMuestra(): React.JSX.Element {
  const [real, setReal] = React.useState(false);

  return (
    <main className="min-h-screen bg-canvas px-8 py-10">
      <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-8">
        <header className="flex flex-col gap-6 border-b border-border pb-8">
          <div className="flex items-center justify-between gap-6">
            <Logo size="md" showDescriptor />
            <Button variant="tertiary" size="sm" asChild>
              <Link href="/design-system">
                <ArrowLeft aria-hidden="true" />
                Sistema de diseño
              </Link>
            </Button>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex max-w-3xl flex-col gap-2">
              <h1 className="text-screen-title text-text-primary">Comprobantes térmicos</h1>
              <p className="text-body text-text-secondary">
                Rollo de 58 mm, solo negro. Cada operación imprime dos copias iguales, en páginas
                separadas para que la impresora corte entre ellas; aquí se ve una. Datos de ejemplo.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setReal((r) => !r)}>
              {real ? "Ver ampliado" : "Tamaño real"}
            </Button>
          </div>
        </header>

        <div className="flex flex-wrap items-start gap-10">
          {MUESTRAS.map((m) => (
            <section key={m.titulo} className="flex flex-col gap-4" aria-labelledby={`muestra-${m.op.codigo}`}>
              <div>
                <h2 id={`muestra-${m.op.codigo}`} className="text-section-title text-text-primary">
                  {m.titulo}
                </h2>
                <p className="text-body-sm text-text-secondary">{m.nota}</p>
              </div>
              <div className="overflow-x-auto pb-2">
                <ComprobanteTermico
                  comprobante={comprobanteDeOperacion(m.op)}
                  sede={SEDE}
                  className={cn("pc-tickets--muestra", real ? null : "pc-tickets--ampliado")}
                />
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
