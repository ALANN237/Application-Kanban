export type DefaultColumn = {
  name: string;
  position: number;
  isDone: boolean;
  wipLimit: number | null;
};

export const DEFAULT_COLUMNS: DefaultColumn[] = [
  { name: "Backlog", position: 0, isDone: false, wipLimit: null },
  { name: "À faire", position: 1, isDone: false, wipLimit: null },
  { name: "En cours", position: 2, isDone: false, wipLimit: 3 },
  { name: "En revue", position: 3, isDone: false, wipLimit: 3 },
  { name: "Terminé", position: 4, isDone: true, wipLimit: null },
];
