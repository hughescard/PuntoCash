"use client";

import * as React from "react";

import { PageHeader } from "@/components/shell/app-shell";
import { PieDeLista, usePaginacion } from "@/components/patterns/pie-de-lista";
import { useVistaDeCaja } from "@/features/worker/caja-context";
import {
  operationMatchesDateFilter,
  operationMatchesDateRange,
  operationMatchesQuery,
  type OperationDateFilter,
} from "@/features/operations/operations-history";
import { OperationsFilters, type OperationsFiltersValue } from "./operations-filters";
import { OperationsTable } from "./operations-table";

const INITIAL_FILTERS: OperationsFiltersValue = {
  query: "",
  servicio: "todos",
  estado: "todos",
  fecha: "todos",
  desde: "",
  hasta: "",
};

function isDefaultFilters(value: OperationsFiltersValue): boolean {
  return (
    value.query.trim() === "" &&
    value.servicio === "todos" &&
    value.estado === "todos" &&
    value.fecha === "todos" &&
    value.desde === "" &&
    value.hasta === ""
  );
}

/**
 * The Worker operational list: find, filter and open an operation. Filtering
 * and pagination run entirely client-side over the mock dataset — the shape
 * a real paginated query should return, so wiring the backend later means
 * replacing `OPERATIONS` and this component's local state with a fetch.
 */
export function OperationsList(): React.JSX.Element {
  /* Las operaciones de esta caja **[R12]**, de la red: las de cualquier
     jornada, también las de otros trabajadores que la operaron antes. */
  const OPERATIONS = useVistaDeCaja().operaciones;
  const [filters, setFilters] = React.useState<OperationsFiltersValue>(INITIAL_FILTERS);

  const filtered = React.useMemo(
    () =>
      OPERATIONS.filter(
        (op) =>
          operationMatchesQuery(op, filters.query) &&
          (filters.servicio === "todos" || op.servicio === filters.servicio) &&
          (filters.estado === "todos" || op.estado === filters.estado) &&
          operationMatchesDateFilter(op, filters.fecha as OperationDateFilter) &&
          (filters.fecha !== "personalizado" ||
            operationMatchesDateRange(op, filters.desde, filters.hasta)),
      ),
    [filters, OPERATIONS],
  );

  function updateFilters(next: OperationsFiltersValue) {
    setFilters(next);
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS);
  }

  const { filas: pageItems, pie } = usePaginacion(filtered, JSON.stringify(filters));

  return (
    <>
      <PageHeader
        title="Operaciones"
        description="Consulta las operaciones realizadas desde tu caja."
      />

      <div className="flex flex-col gap-6">
        <OperationsFilters
          value={filters}
          onChange={updateFilters}
          onClear={clearFilters}
          hasActiveFilters={!isDefaultFilters(filters)}
        />

        <OperationsTable operations={pageItems} onClearFilters={clearFilters} />

        <PieDeLista pie={pie} nombre={["operación", "operaciones"]} className="mt-0" />
      </div>
    </>
  );
}
