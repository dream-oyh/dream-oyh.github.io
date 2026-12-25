import type { Game } from "../types/game";
import rawGames from "./games.json";

export const gameList: Game[] = rawGames as Game[];
