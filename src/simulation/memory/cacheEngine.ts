// Cache Mapping & AMAT Simulation Engine (CH6)
// Default textbook config: Main Memory = 128B (32 blocks B0..B31), Cache = 32B (8 lines L0..L7), Block = 4B

export type CacheMappingMode = 'direct' | 'fully-associative';
export type ReplacementPolicy = 'LRU' | 'FIFO' | 'LFU' | 'Random';
export type WritePolicy = 'write-through' | 'write-back';
export type MissType = 'Compulsory' | 'Capacity' | 'Conflict' | null;

export interface CacheLineState {
  lineIndex: number; // L0..L7
  valid: 0 | 1;
  dirty: 0 | 1;
  tag: number | null;
  blockId: number | null; // B0..B31
  lastUsedStep: number;
  insertedStep: number;
  freq: number;
  dataPreview: string; // e.g. "B22[0..3]"
}

export interface CacheStepResult {
  step: number; // 1-based
  blockId: number;
  byteAddr: number;
  addrBin7: string; // 7-bit address
  tagBits: string;
  indexBits: string;
  offsetBits: string;
  tagVal: number;
  indexVal: number | null;
  offsetVal: number;
  op: 'READ' | 'WRITE';
  hit: boolean;
  missType: MissType;
  targetLine: number;
  evictedBlock: number | null;
  wroteBackDirty: boolean;
  writeBufferUsed: boolean;
  linesSnapshot: CacheLineState[];
  hitsSoFar: number;
  missesSoFar: number;
  hitRate: number;
  missRate: number;
  amat: number;
  description: string;
}

export const CACHE_CONFIG = {
  mainMemBytes: 128, // 2^7
  cacheBytes: 32, // 2^5
  blockBytes: 4, // 2^2
  numBlocks: 32, // B0..B31
  numLines: 8, // L0..L7
  hitTime: 1, // cycles
  missPenalty: 20, // cycles (configurable in UI)
};

export interface CacheAccessItem {
  blockId: number;
  op?: 'READ' | 'WRITE';
}

export function simulateCacheAccesses(
  accesses: CacheAccessItem[],
  mapping: CacheMappingMode,
  replacement: ReplacementPolicy,
  writePolicy: WritePolicy,
  hitTime = CACHE_CONFIG.hitTime,
  missPenalty = CACHE_CONFIG.missPenalty
): CacheStepResult[] {
  const numLines = CACHE_CONFIG.numLines; // 8
  const lines: CacheLineState[] = Array.from({ length: numLines }, (_, i) => ({
    lineIndex: i,
    valid: 0,
    dirty: 0,
    tag: null,
    blockId: null,
    lastUsedStep: -1,
    insertedStep: -1,
    freq: 0,
    dataPreview: '—',
  }));

  const seenBlocks = new Set<number>();
  let hits = 0;
  let misses = 0;
  const results: CacheStepResult[] = [];

  for (let i = 0; i < accesses.length; i++) {
    const step = i + 1;
    const blockId = ((accesses[i].blockId % 32) + 32) % 32;
    const op = accesses[i].op ?? 'READ';
    const byteAddr = blockId * CACHE_CONFIG.blockBytes; // offset = 0
    const addrBin7 = byteAddr.toString(2).padStart(7, '0');

    // Direct-mapped: 2-bit tag | 3-bit index | 2-bit offset
    // Fully-associative: 5-bit tag | 0-bit index | 2-bit offset
    const offsetBits = addrBin7.slice(5, 7);
    const offsetVal = parseInt(offsetBits, 2);
    const tagBits = mapping === 'direct' ? addrBin7.slice(0, 2) : addrBin7.slice(0, 5);
    const indexBits = mapping === 'direct' ? addrBin7.slice(2, 5) : '—';
    const tagVal = parseInt(tagBits, 2);
    const indexVal = mapping === 'direct' ? parseInt(indexBits, 2) : null;

    let hitLine = -1;
    if (mapping === 'direct' && indexVal !== null) {
      const l = lines[indexVal];
      if (l.valid === 1 && l.tag === tagVal) hitLine = indexVal;
    } else {
      hitLine = lines.findIndex((l) => l.valid === 1 && l.tag === tagVal);
    }

    let hit = false;
    let missType: MissType = null;
    let targetLine = 0;
    let evictedBlock: number | null = null;
    let wroteBackDirty = false;
    let writeBufferUsed = false;
    let description = '';

    if (hitLine !== -1) {
      hit = true;
      hits++;
      targetLine = hitLine;
      const line = lines[hitLine];
      line.lastUsedStep = step;
      line.freq++;
      if (op === 'WRITE') {
        if (writePolicy === 'write-back') {
          line.dirty = 1;
          description = `CACHE HIT (WRITE) tại L${hitLine}: B${blockId} khớp Tag ${tagBits}. Đánh dấu Dirty=1 (Write-back).`;
        } else {
          writeBufferUsed = true;
          description = `CACHE HIT (WRITE) tại L${hitLine}: B${blockId} khớp Tag ${tagBits}. Ghi qua Write Buffer xuống RAM (Write-through).`;
        }
      } else {
        description = `CACHE HIT (READ) tại L${hitLine}: V=1 và Tag ${tagBits} khớp → trả B${blockId} ngay lập tức (${hitTime} CC).`;
      }
    } else {
      misses++;
      const wasSeen = seenBlocks.has(blockId);
      const cacheFull = lines.every((l) => l.valid === 1);

      if (!wasSeen) {
        missType = 'Compulsory';
      } else if (mapping === 'direct') {
        missType = 'Conflict';
      } else {
        missType = cacheFull ? 'Capacity' : 'Compulsory';
      }

      if (mapping === 'direct' && indexVal !== null) {
        targetLine = indexVal;
      } else {
        const emptyIdx = lines.findIndex((l) => l.valid === 0);
        if (emptyIdx !== -1) {
          targetLine = emptyIdx;
        } else {
          // Pick victim by replacement policy
          if (replacement === 'LRU') {
            targetLine = lines.reduce((best, cur, idx) =>
              cur.lastUsedStep < lines[best].lastUsedStep ? idx : best,
              0
            );
          } else if (replacement === 'FIFO') {
            targetLine = lines.reduce((best, cur, idx) =>
              cur.insertedStep < lines[best].insertedStep ? idx : best,
              0
            );
          } else if (replacement === 'LFU') {
            targetLine = lines.reduce((best, cur, idx) =>
              cur.freq < lines[best].freq ? idx : best,
              0
            );
          } else {
            // Deterministic pseudo-random based on step & blockId so Step Back is consistent
            targetLine = (step * 7 + blockId * 3) % numLines;
          }
        }
      }

      const victim = lines[targetLine];
      if (victim.valid === 1 && victim.blockId !== null) {
        evictedBlock = victim.blockId;
        if (writePolicy === 'write-back' && victim.dirty === 1) {
          wroteBackDirty = true;
        }
      }

      lines[targetLine] = {
        lineIndex: targetLine,
        valid: 1,
        dirty: op === 'WRITE' && writePolicy === 'write-back' ? 1 : 0,
        tag: tagVal,
        blockId,
        lastUsedStep: step,
        insertedStep: step,
        freq: 1,
        dataPreview: `B${blockId}[0..3]`,
      };

      if (op === 'WRITE' && writePolicy === 'write-through') {
        writeBufferUsed = true;
      }

      description = `CACHE MISS (${missType}) → nạp B${blockId} từ RAM vào L${targetLine}` +
        (evictedBlock !== null ? ` (thay thế B${evictedBlock}${wroteBackDirty ? ' — ghi trả Dirty xuống RAM!' : ''})` : '') +
        `.`;
    }

    seenBlocks.add(blockId);
    const total = hits + misses;
    const hitRate = hits / total;
    const missRate = 1 - hitRate;
    const amat = hitTime + missRate * missPenalty;

    results.push({
      step,
      blockId,
      byteAddr,
      addrBin7,
      tagBits,
      indexBits,
      offsetBits,
      tagVal,
      indexVal,
      offsetVal,
      op,
      hit,
      missType,
      targetLine,
      evictedBlock,
      wroteBackDirty,
      writeBufferUsed,
      linesSnapshot: lines.map((l) => ({ ...l })),
      hitsSoFar: hits,
      missesSoFar: misses,
      hitRate,
      missRate,
      amat,
      description,
    });
  }

  return results;
}
