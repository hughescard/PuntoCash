"use client";

import * as React from "react";
import { History } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { PageHeader } from "@/components/shell/app-shell";
import { PieDeLista, usePaginacion } from "@/components/patterns/pie-de-lista";
import {
  getCajaActions,
  metricasDelDia,
  movementMatchesDateFilter,
  movementMatchesQuery,
  type CajaMovementDateFilter,
} from "@/features/caja/caja-data";
import { useCaja } from "@/features/caja/use-caja";
import { useVistaDeCaja } from "@/features/worker/caja-context";
import { AvisoDeCaja } from "../aviso-de-caja";
import { AlertasDeCaja } from "../alertas-de-caja";
import { CajaActionsCard } from "./caja-actions-card";
import { CajaBalancesCard } from "./caja-balances-card";
import { CajaMetrics } from "./caja-metrics";
import { CajaMovementsFilters, type CajaMovementsFiltersValue } from "./caja-movements-filters";
import { CajaMovementsTable } from "./caja-movements-table";
import { CajaPrintableSummary } from "./caja-printable-summary";
import { CajaSummaryCard } from "./caja-summary-card";

const INITIAL_FILTERS: CajaMovementsFiltersValue = {
  query: "",
  tipo: "todos",
  moneda: "todas",
  fecha: "todos",
};

function isDefaultFilters(value: CajaMovementsFiltersValue): boolean {
  return (
    value.query.trim() === "" &&
    value.tipo === "todos" &&
    value.moneda === "todas" &&
    value.fecha === "todos"
  );
}

/**
 * The Worker Caja screen: an operational, read-only view of the register —
 * balances, today's metrics, a movement ledger and an alerts panel — plus an
 * actions area that visibly prepares the fund/adjust/transfer/close flows
 * this first phase does not implement yet (see `CAJA_ACTIONS`).
 */
export function CajaView(): React.JSX.Element {
  // Repone la jornada que el equipo tenga guardada y vuelve a pintar cuando el
  // libro cambia (`features/caja/use-caja.ts`).
  const caja = useCaja();
  const vista = useVistaDeCaja();
  const [filters, setFilters] = React.useState<CajaMovementsFiltersValue>(INITIAL_FILTERS);

  const filtered = React.useMemo(
    () =>
      caja.movimientos.filter(
        (movement) =>
          movementMatchesQuery(movement, filters.query) &&
          (filters.tipo === "todos" || movement.tipo === filters.tipo) &&
          (filters.moneda === "todas" || movement.currency === filters.moneda) &&
          movementMatchesDateFilter(movement, filters.fecha as CajaMovementDateFilter),
      ),
    [filters, caja.movimientos],
  );

  function updateFilters(next: CajaMovementsFiltersValue) {
    setFilters(next);
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS);
  }

  const { filas: pageItems, pie } = usePaginacion(filtered, JSON.stringify(filters));

  return (
    <>
      <PageHeader
        title="Caja"
        description="Consulta el estado de tu caja, sus monedas y su libro de movimientos."
      />

      <div className="flex flex-col gap-6 print:hidden">
        <CajaSummaryCard summary={caja.summary} />

        <AvisoDeCaja />
        <AlertasDeCaja />

        <CajaBalancesCard monedas={caja.monedas} />

        <CajaMetrics metrics={metricasDelDia(caja.movimientos)} />

        <Card>
          <CardHeader>
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-subtle text-primary"
              >
                <History className="size-[18px]" />
              </span>
              <CardTitle>Movimientos de caja</CardTitle>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-4 px-0 pb-6">
            <div className="px-6">
              <CajaMovementsFilters
                value={filters}
                onChange={updateFilters}
                onClear={clearFilters}
                hasActiveFilters={!isDefaultFilters(filters)}
              />
            </div>

            <CajaMovementsTable movements={pageItems} onClearFilters={clearFilters} />

            <PieDeLista pie={pie} nombre={["movimiento", "movimientos"]} className="mt-0 px-6" />
          </CardContent>
        </Card>

        <CajaActionsCard
          actions={getCajaActions({ hayJornada: caja.jornada !== null, propia: caja.jornadaAbierta, bloqueada: vista.bloqueo !== null, otraCaja: vista.jornadaEnOtraCaja !== null })}
          onPrint={() => window.print()}
        />
      </div>

      <CajaPrintableSummary summary={caja.summary} monedas={caja.monedas} />
    </>
  );
}
