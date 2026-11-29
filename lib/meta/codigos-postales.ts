import { slugifyUbicacion } from "@/lib/ubicaciones";

/**
 * Código postal representativo de cada zona del sitio, para el catálogo de Meta:
 * lo pide en cada aviso y el formulario de carga no lo guarda.
 *
 * Es aproximado a propósito (un barrio tiene varios; de un partido va el de su
 * ciudad cabecera). La ubicación exacta viaja aparte, en latitud y longitud.
 * Las claves son los valores de `lib/ubicaciones.ts`: si se agrega una zona
 * allá, sumarla acá.
 */
const CABA: Record<string, string> = {
  "Agronomía": "1417", "Almagro": "1183", "Balvanera": "1203", "Barracas": "1269",
  "Belgrano": "1428", "Boedo": "1230", "Caballito": "1424", "Chacarita": "1427",
  "Coghlan": "1430", "Colegiales": "1426", "Constitución": "1151", "Flores": "1406",
  "Floresta": "1407", "La Boca": "1166", "La Paternal": "1416", "Liniers": "1408",
  "Mataderos": "1440", "Monte Castro": "1417", "Montserrat": "1091", "Nueva Pompeya": "1437",
  "Núñez": "1429", "Palermo": "1425", "Parque Avellaneda": "1407", "Parque Chacabuco": "1424",
  "Parque Chas": "1431", "Parque Patricios": "1263", "Puerto Madero": "1107", "Recoleta": "1113",
  "Retiro": "1059", "Saavedra": "1430", "San Cristóbal": "1227", "San Nicolás": "1043",
  "San Telmo": "1098", "Versalles": "1408", "Villa Crespo": "1414", "Villa del Parque": "1417",
  "Villa Devoto": "1419", "Villa General Mitre": "1416", "Villa Lugano": "1439", "Villa Luro": "1408",
  "Villa Ortúzar": "1427", "Villa Pueyrredón": "1419", "Villa Real": "1408", "Villa Riachuelo": "1439",
  "Villa Santa Rita": "1416", "Villa Soldati": "1437", "Villa Urquiza": "1431", "Vélez Sársfield": "1407",
};

const PROVINCIA: Record<string, string> = {
  // GBA
  "Campana": "2804", "Escobar": "1625", "Exaltación de la Cruz": "2812", "Pilar": "1629",
  "San Fernando": "1646", "San Isidro": "1642", "Tigre": "1648", "Vicente López": "1638",
  "Zárate": "2800", "Hurlingham": "1686", "Ituzaingó": "1714", "José C. Paz": "1665",
  "Malvinas Argentinas": "1613", "Moreno": "1744", "Morón": "1708", "San Martín": "1650",
  "Tres de Febrero": "1678", "La Matanza": "1754", "Luján": "6700", "Marcos Paz": "1727",
  "Mercedes": "6600", "Merlo": "1722", "Navarro": "6605", "Almirante Brown": "1846",
  "Avellaneda": "1870", "Berazategui": "1884", "Esteban Echeverría": "1842", "Ezeiza": "1804",
  "Florencio Varela": "1888", "Lanús": "1824", "Lomas de Zamora": "1832", "Presidente Perón": "1862",
  "Quilmes": "1878", "San Vicente": "1865",
  // Interior de la provincia
  "Adolfo Alsina": "6430", "Adolfo Gonzales Chaves": "7513", "Alberti": "6634", "Arrecifes": "2740",
  "Ayacucho": "7150", "Azul": "7300", "Bahía Blanca": "8000", "Balcarce": "7620",
  "Baradero": "2942", "Benito Juárez": "7020", "Berisso": "1923", "Bolívar": "6550",
  "Brandsen": "1980", "Bragado": "6640", "Carmen de Areco": "6725", "Castelli": "7114",
  "Cañuelas": "1814", "Chascomús": "7130", "Chivilcoy": "6620", "Colón": "2720",
  "Coronel Dorrego": "8150", "Coronel Pringles": "7530", "Coronel Rosales": "8109", "Coronel Suárez": "7540",
  "Daireaux": "6555", "Dolores": "7100", "Ensenada": "1925", "Florentino Ameghino": "6064",
  "General Alvarado": "7607", "General Alvear": "7263", "General Arenales": "6005", "General Belgrano": "7223",
  "General Guido": "7118", "General Juan Madariaga": "7163", "General La Madrid": "7406", "General Las Heras": "1741",
  "General Lavalle": "7103", "General Paz": "1987", "General Pinto": "6050", "General Pueyrredón": "7600",
  "General Rodríguez": "1748", "General San Martín": "1650", "General Viamonte": "6015", "General Villegas": "6230",
  "Guaminí": "6435", "Hipólito Yrigoyen": "6465", "Junín": "6000", "La Costa": "7108",
  "La Plata": "1900", "Laprida": "7414", "Las Flores": "7200", "Leandro N. Alem": "6030",
  "Lincoln": "6070", "Lobería": "7635", "Lobos": "7240", "Lezama": "7116",
  "Maipú": "7160", "Mar Chiquita": "7174", "Magdalena": "1913", "Monte": "7220",
  "Monte Hermoso": "8153", "Necochea": "7630", "Nueve de Julio": "6500", "Olavarría": "7400",
  "Patagones": "8504", "Pehuajó": "6450", "Pellegrini": "6346", "Pergamino": "2700",
  "Pinamar": "7167", "Puan": "8180", "Punta Indio": "1917", "Ramallo": "2915",
  "Rauch": "7203", "Rivadavia": "6237", "Rojas": "2705", "Roque Pérez": "7245",
  "Saavedra": "8170", "Saladillo": "7260", "Salliqueló": "6339", "Salto": "2741",
  "San Andrés de Giles": "6720", "San Antonio de Areco": "2760", "San Cayetano": "7521", "San Nicolás": "2900",
  "San Pedro": "2930", "Suipacha": "6612", "Tandil": "7000", "Tapalqué": "7303",
  "Tordillo": "7101", "Tornquist": "8160", "Trenque Lauquen": "6400", "Tres Arroyos": "7500",
  "Tres Lomas": "6409", "Veinticinco de Mayo": "6660", "Villa Gesell": "7165", "Villarino": "8132",
};

function porSlug(tabla: Record<string, string>) {
  return new Map(Object.entries(tabla).map(([zona, cp]) => [slugifyUbicacion(zona), cp]));
}

const POR_ZONA = {
  "Ciudad Autónoma de Buenos Aires": porSlug(CABA),
  "Provincia de Buenos Aires": porSlug(PROVINCIA),
};

/** `undefined` si la zona no está en la tabla: no se inventa un código. */
export function codigoPostal(provincia: string, barrio: string): string | undefined {
  return POR_ZONA[provincia as keyof typeof POR_ZONA]?.get(slugifyUbicacion(barrio));
}
