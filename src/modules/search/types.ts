export type SearchResult = {
  id: string;
  kind: "orden" | "vehiculo" | "propietario";
  label: string;
  detail: string;
};
export const resultKinds = {
  orden: "Orden",
  vehiculo: "Vehiculo",
  propietario: "Propietario",
};
export function searchHref(result: SearchResult) {
  const paths = {
    orden: "ordenes",
    vehiculo: "vehiculos",
    propietario: "propietarios",
  };
  return "/gestion/" + paths[result.kind] + "?detalle=" + result.id;
}
