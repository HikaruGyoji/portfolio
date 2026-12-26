import { fromEquatorial } from './astro';

/** Hipparcos positions (ESA, 1997), in degrees. Only the stars that stand for a piece of work. */
const POSITIONS = {
  // The Big Dipper
  Dubhe: [165.9327, 61.7511],
  Merak: [165.46, 56.3823],
  Phecda: [178.4573, 53.6947],
  Megrez: [183.856, 57.0326],
  Alioth: [193.5068, 55.9598],
  Mizar: [200.9809, 54.9254],
  Alkaid: [206.8856, 49.3133],
  // Cassiopeia
  Segin: [28.5987, 63.6701],
  Ruchbah: [21.4525, 60.2354],
  Navi: [14.1771, 60.7167],
  Schedar: [10.1266, 56.5374],
  Caph: [2.292, 59.1502],
  // Draco, from the head to the tip of the tail
  Eltanin: [269.1516, 51.489],
  Rastaban: [262.6082, 52.3014],
  Kuma: [263.0662, 55.1728],
  Grumium: [268.3818, 56.8725],
  Altais: [288.1381, 67.6613],
  Tyl: [297.0426, 70.2678],
  Batentaban: [275.2597, 72.7337],
  Dziban: [265.4846, 72.1495],
  'Omega Draconis': [264.2379, 68.7580],
  Aldhibah: [257.1968, 65.7146],
  Athebyne: [245.9979, 61.5141],
  'Theta Draconis': [240.4738, 58.5644],
  Edasich: [231.2324, 58.966],
  Thuban: [211.0976, 64.3758],
  'Kappa Draconis': [188.371, 69.7882],
  Giausar: [172.8512, 69.3311],
  // The one that stays put
  Polaris: [37.9461, 89.2641],
} satisfies Record<string, [number, number]>;

export type StarName = keyof typeof POSITIONS;

export const starDirection = (name: StarName) => fromEquatorial(...(POSITIONS[name] as [number, number]));

export const DIPPER: StarName[] = ['Dubhe', 'Merak', 'Phecda', 'Megrez', 'Alioth', 'Mizar', 'Alkaid'];
export const CASSIOPEIA: StarName[] = ['Segin', 'Ruchbah', 'Navi', 'Schedar', 'Caph'];
export const DRACO: StarName[] = [
  'Giausar', 'Kappa Draconis', 'Thuban', 'Edasich', 'Theta Draconis', 'Athebyne', 'Aldhibah', 'Omega Draconis', 'Dziban',
  'Batentaban', 'Tyl', 'Altais', 'Grumium', 'Kuma', 'Rastaban', 'Eltanin',
];

const chain = (names: StarName[]) => names.slice(1).map((name, i): [StarName, StarName] => [names[i], name]);

export const FIGURES = {
  dipper: [...chain(DIPPER), ['Megrez', 'Dubhe'] as [StarName, StarName]],
  cassiopeia: chain(CASSIOPEIA),
  draco: [...chain(DRACO), ['Eltanin', 'Grumium'] as [StarName, StarName]],
};
export type Figure = keyof typeof FIGURES;
