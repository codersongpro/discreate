/* 차시 → 탐구 실험 연결 */
import type { ComponentType } from 'react';
import type { ExplorerKey } from '../content/curriculum';
import { SetSortExplorer, VennExplorer, SubsetsExplorer, VennCountExplorer, LogicExplorer, TruthExplorer, ImplicationExplorer, KnightsExplorer, FilterExplorer, JoinExplorer } from './SetLogic';
import { CountTreeExplorer, PermExplorer, PascalExplorer, PigeonExplorer, ParityExplorer, StairsExplorer, BinaryExplorer } from './Counting';
import { DegreeExplorer, BlockExplorer, EulerExplorer, DijkstraExplorer, ColoringExplorer, TreeExplorer, MstExplorer } from './Graphs';
import { BalanceExplorer, PlaceExplorer, MachineExplorer, MachineDesignExplorer, StackExplorer, ReviewExplorer } from './Algorithms';

export const EXPLORERS: Record<ExplorerKey, ComponentType> = {
  setSort: SetSortExplorer, venn: VennExplorer, subsets: SubsetsExplorer, vennCount: VennCountExplorer,
  logic: LogicExplorer, truth: TruthExplorer, implication: ImplicationExplorer, knights: KnightsExplorer, filter: FilterExplorer, join: JoinExplorer,
  countTree: CountTreeExplorer, perm: PermExplorer, pascal: PascalExplorer, pigeon: PigeonExplorer, parity: ParityExplorer, stairs: StairsExplorer, binary: BinaryExplorer,
  degree: DegreeExplorer, block: BlockExplorer, euler: EulerExplorer, dijkstra: DijkstraExplorer, coloring: ColoringExplorer, tree: TreeExplorer, mst: MstExplorer,
  balance: BalanceExplorer, place: PlaceExplorer, machine: MachineExplorer, machineDesign: MachineDesignExplorer, stack: StackExplorer, review: ReviewExplorer,
};
