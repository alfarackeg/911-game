import { CHARACTERS, type CharacterId } from '../characterData';
import { CharacterModel } from '../CharacterModel';
import { NasrModel } from './NasrModel';
import { FerasModel } from './FerasModel';
import { DiabloModel } from './DiabloModel';
import { AblenkenoModel } from './AblenkenoModel';
import { Model7at7ot } from './7at7otModel';
import { BadModel } from './badModel';

/** Approved character models. Anyone missing here still uses the placeholder. */
const MODELS: Partial<Record<CharacterId, typeof CharacterModel>> = {
  Nasr: NasrModel,
  Feras: FerasModel,
  Diablo: DiabloModel,
  Ablenkeno: AblenkenoModel,
  '7at7ot': Model7at7ot,
  bad: BadModel,
};

export function createModel(id: CharacterId): CharacterModel {
  const Model = MODELS[id] ?? CharacterModel;
  return new Model(CHARACTERS[id]);
}
