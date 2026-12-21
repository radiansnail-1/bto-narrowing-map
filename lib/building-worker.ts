import {
  extrudeBuildingTile,
  type BuildingTileBuffers,
  type BuildingWorkerRequest,
  type BuildingWorkerResponse,
} from './map-assets';

interface WorkerScope {
  onmessage: ((event: MessageEvent<BuildingWorkerRequest>) => void) | null;
  postMessage(message: BuildingWorkerResponse, transfer: Transferable[]): void;
}

const DEFAULT_BATCH_SIZE = 8;
const workerSelf = self as unknown as WorkerScope;

workerSelf.onmessage = (event) => {
  const { buffer, tiles, batchSize = DEFAULT_BATCH_SIZE } = event.data;
  if (tiles.length === 0) {
    workerSelf.postMessage({ tiles: [], done: true }, []);
    return;
  }
  const stepSize = Math.max(1, batchSize);
  for (let index = 0; index < tiles.length; index += stepSize) {
    const end = Math.min(tiles.length, index + stepSize);
    const batch: BuildingTileBuffers[] = [];
    const transfer: Transferable[] = [];
    for (let i = index; i < end; i += 1) {
      const extruded = extrudeBuildingTile(buffer, tiles[i]);
      batch.push(extruded);
      transfer.push(extruded.positions.buffer, extruded.colors.buffer, extruded.indices.buffer);
    }
    workerSelf.postMessage({ tiles: batch, done: end >= tiles.length }, transfer);
  }
};
