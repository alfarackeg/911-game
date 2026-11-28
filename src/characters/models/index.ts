import { CHARACTERS, type CharacterId } from '../characterData';
import { CharacterModel } from '../CharacterModel';
import { NasrModel } from './NasrModel';
import { FerasModel } from './FerasModel';
import { DiabloModel } from './DiabloModel';
import { AblenkenoModel } from './AblenkenoModel';

/** Approved character models. Anyone missing here still uses the placeholder. */
const MODELS: Partial<Record<CharacterId, typeof CharacterModel>> = {
  Nasr: NasrModel,
  Feras: FerasModel,
  Diablo: DiabloModel,
  Ablenkeno: AblenkenoModel,
};

export function createModel(id: CharacterId): CharacterModel {
  const Model = MODELS[id] ?? CharacterModel;
  return new Model(CHARACTERS[id]);
}
