/** Règles pures du calcul de voyage (reprises de Travel Calculator 3.1.0, SalieriC). Vitesses en miles par heure. */

export const TRANSPORTS = [
  { id: "foot", name: "À pied", speedPerHour: 3, image: "foot.webp" },
  { id: "horse", name: "À cheval", speedPerHour: 3.75, image: "horse.webp" },
  { id: "earlyCar", name: "Ancienne voiture", speedPerHour: 25, image: "earlyCar.webp" },
  { id: "modernCar", name: "Voiture moderne", speedPerHour: 50, image: "modernCar.webp" },
  { id: "sailingShip", name: "Bateau à voiles", speedPerHour: 3.75, image: "sailingShip.webp" },
  { id: "steamShip", name: "Bateau à vapeur", speedPerHour: 5, image: "steamShip.webp" },
  { id: "modernShip", name: "Bateau moderne", speedPerHour: 25, image: "modernShip.webp" },
  { id: "highSpeedFerry", name: "Ferry à haute vélocité", speedPerHour: 50, image: "highSpeedFerry.webp" },
  { id: "steamTrain", name: "Train à vapeur", speedPerHour: 7.5, image: "steamTrain.webp" },
  { id: "modernPassengerTrain", name: "Train de passagers moderne", speedPerHour: 50, image: "modernPassengerTrain.webp" },
  { id: "propPlane", name: "Avion à hélices", speedPerHour: 125, image: "propPlane.webp" },
  { id: "commercialJet", name: "Avion de ligne moderne", speedPerHour: 500, image: "commercialJet.webp" }
];

const MILES_PER_KM = 0.621371192237334;
const HOURS_PER_TRAVEL_DAY = 8;

/** Nombre strictement positif (virgule acceptée), sinon null. */
export function parseDistance(text) {
  const n = Number(String(text ?? "").trim().replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Temps à 8 h de route par jour (`days`, `hours`) et non-stop (`rawDays`, `rawHours`). */
export function travelTimes({ distance, unit, speedPerHour }) {
  const miles = unit === "km" ? distance * MILES_PER_KM : distance;
  const perDay = miles / (speedPerHour * HOURS_PER_TRAVEL_DAY);
  const days = Math.floor(perDay);
  const raw = miles / speedPerHour;
  return {
    days,
    hours: Math.floor((perDay - days) * HOURS_PER_TRAVEL_DAY),
    rawDays: Math.floor(raw / 24),
    rawHours: Math.floor(raw % 24)
  };
}
