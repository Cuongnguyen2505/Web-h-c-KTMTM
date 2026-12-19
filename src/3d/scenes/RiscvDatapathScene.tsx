// Module 3 (CH5): Single-Cycle, Multicycle & 5-Stage Pipelined RISC-V Datapath with Forwarding & Load-Use Stall
import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import { simulatePipelineProgram } from '../../simulation/riscv/pipelineEngine';
import { simulateSingleCycleProgram } from '../../simulation/riscv/singleCycleEngine';
import { getActiveRiscvPreset, useSimStore } from '../../store/useSimStore';
import { BusWire3D } from '../common/DataPacket3D';
import { HardwareBlock3D } from '../common/HardwareBlock3D';

function SingleCycleOrMulti3D({ isMulti }: { isMulti: boolean }) {
  const riscvPresetId = useSimStore((s) => s.riscvPresetId);
  const customCode = useSimStore((s) => s.customCode);
  const cycleIndex = useSimStore((s) => s.cycleIndex);

  const states = useMemo(() => {
    const p = getActiveRiscvPreset(riscvPresetId);
    return simulateSingleCycleProgram(customCode, p.initialRegs, p.initialMem);
  }, [riscvPresetId, customCode]);

  const cur = states[Math.min(cycleIndex, Math.max(0, states.length - 1))];
  if (!cur) return null;

  const isOn = (id: string) => cur.activeBlocks.includes(id);
  const sig = cur.signals;

  return (
    <group position={[0, 0.3, 0]}>
      <Text position={[0, 4.6, -1]} fontSize={0.36} color="#E2E8F0" anchorX="center">
        {`${isMulti ? 'Multicycle' : 'Single-Cycle'} RV32I: ${cur.instruction.raw}`}
      </Text>
      <Text position={[0, 4.05, -1]} fontSize={0.21} color="#F59E0B" anchorX="center">
        {`ALUSrc=${sig.ALUSrc}  MemtoReg=${sig.MemtoReg}  RegWrite=${sig.RegWrite}  MemRead=${sig.MemRead}  MemWrite=${sig.MemWrite}  Branch=${sig.Branch}  ALUOp=${sig.ALUOp}  ALUCtrl=${sig.ALUControl}`}
      </Text>

      {/* PC */}
      <HardwareBlock3D
        position={[-7.6, 0.8, 0]}
        size={[1.3, 1.8, 0.8]}
        label="PC"
        sublabel={`0x${cur.pc.toString(16).slice(-4)}`}
        active={isOn('PC')}
        tooltip={{ title: 'Program Counter', description: `Hiện tại: 0x${cur.pc.toString(16)} → Tiếp: 0x${cur.nextPc.toString(16)}` }}
      />

      {/* Add (+4) */}
      <HardwareBlock3D
        position={[-5.4, 2.7, 0]}
        size={[1.6, 1.0, 0.7]}
        label="Add (+4)"
        sublabel={`0x${(cur.pc + 4).toString(16).slice(-4)}`}
        active={isOn('ADD4')}
      />

      {/* Instruction Memory / Unified Memory */}
      <HardwareBlock3D
        position={[-5.2, 0.6, 0]}
        size={[2.2, 2.4, 0.9]}
        label={isMulti ? 'Unified\nMemory' : 'Instr.\nMemory'}
        sublabel={cur.instruction.mnemonic}
        active={isOn('IMEM')}
        activeColor="#06B6D4"
      />

      {/* Control Unit */}
      <HardwareBlock3D
        position={[-1.8, 2.8, 0]}
        size={[2.4, 1.25, 0.8]}
        label="Control Unit"
        sublabel={`op=${cur.instruction.opcode}`}
        active={isOn('CTRL')}
        activeColor="#F59E0B"
      />

      {/* Extra Multicycle Registers */}
      {isMulti && (
        <group position={[-3.3, -1.6, 0]}>
          <HardwareBlock3D position={[0, 0, 0]} size={[1.1, 0.8, 0.6]} label="IR" sublabel={`IRW=${sig.IRWrite}`} active activeColor="#F59E0B" />
          <HardwareBlock3D position={[1.4, 0, 0]} size={[1.1, 0.8, 0.6]} label="MDR" active activeColor="#06B6D4" />
          <HardwareBlock3D position={[2.8, 0, 0]} size={[1.1, 0.8, 0.6]} label="A" sublabel={`${cur.rs1Val}`} active activeColor="#06B6D4" />
          <HardwareBlock3D position={[4.2, 0, 0]} size={[1.1, 0.8, 0.6]} label="B" sublabel={`${cur.rs2Val}`} active activeColor="#06B6D4" />
          <HardwareBlock3D position={[5.6, 0, 0]} size={[1.4, 0.8, 0.6]} label="ALUOut" sublabel={`${cur.aluResult}`} active activeColor="#10B981" />
        </group>
      )}

      {/* Registers (RF) */}
      <HardwareBlock3D
        position={[-2.0, 0.6, 0]}
        size={[2.4, 2.5, 0.9]}
        label="Registers\n(RF)"
        sublabel={`rs1=${cur.rs1Val} rs2=${cur.rs2Val}`}
        active={isOn('RF')}
        activeColor="#06B6D4"
      />

      {/* Imm Gen */}
      <HardwareBlock3D
        position={[-2.0, -1.7 + (isMulti ? -1.1 : 0), 0]}
        size={[2.2, 1.0, 0.7]}
        label="Imm Gen"
        sublabel={`imm=${cur.instruction.imm}`}
        active={isOn('IMMGEN')}
        activeColor="#06B6D4"
      />

      {/* MUX ALUSrc */}
      <HardwareBlock3D
        position={[0.3, 0.2, 0]}
        size={[0.85, 1.35, 0.65]}
        label="Mux"
        sublabel={`${sig.ALUSrc}`}
        active={isOn('MUX_ALUSRC')}
        activeColor="#F59E0B"
      />

      {/* ALU */}
      <HardwareBlock3D
        position={[2.0, 0.6, 0]}
        size={[1.9, 2.2, 0.9]}
        label="ALU"
        sublabel={`${sig.ALUFunction}\n= ${cur.aluResult}`}
        active={isOn('ALU')}
        activeColor="#10B981"
      />

      {/* ALU Control */}
      <HardwareBlock3D
        position={[2.0, -1.35 + (isMulti ? -1.1 : 0), 0]}
        size={[1.9, 0.95, 0.7]}
        label="ALU Ctrl"
        sublabel={sig.ALUControl}
        active={isOn('ALUCTRL')}
        activeColor="#F59E0B"
      />

      {/* Add Sum (BTA) & AND (Branch & Zero) */}
      <HardwareBlock3D
        position={[2.0, 2.8, 0]}
        size={[1.9, 1.0, 0.7]}
        label="Add Sum"
        sublabel="BTA"
        active={isOn('ADDSUM')}
        activeColor="#06B6D4"
      />
      <HardwareBlock3D
        position={[4.2, 2.8, 0]}
        size={[1.2, 0.9, 0.65]}
        label="AND"
        sublabel={`PCSrc=${sig.PCSrc}`}
        active={isOn('AND_BR')}
        activeColor={sig.PCSrc === 1 ? '#10B981' : '#F59E0B'}
      />

      {/* Data Memory */}
      <HardwareBlock3D
        position={[4.9, 0.4, 0]}
        size={[2.2, 2.4, 0.9]}
        label="Data\nMemory"
        sublabel={sig.MemRead ? `R:${cur.memReadData}` : sig.MemWrite ? `W:${cur.rs2Val}` : 'idle'}
        active={isOn('DMEM')}
        activeColor="#06B6D4"
      />

      {/* MUX MemtoReg */}
      <HardwareBlock3D
        position={[7.2, 0.6, 0]}
        size={[0.9, 1.5, 0.65]}
        label="Mux"
        sublabel={`WB=${sig.MemtoReg}`}
        active={isOn('MUX_MEMTOREG')}
        activeColor="#F59E0B"
      />

      {/* Main Wires */}
      <BusWire3D points={[[-6.9, 0.8, 0], [-6.3, 0.8, 0]]} color="#06B6D4" active={isOn('IMEM')} />
      <BusWire3D points={[[-6.9, 1.4, 0], [-6.2, 2.7, 0]]} color="#06B6D4" active={isOn('ADD4')} />
      <BusWire3D points={[[-4.1, 0.8, 0], [-3.2, 0.8, 0]]} color="#06B6D4" active={isOn('RF')} />
      <BusWire3D points={[[-4.1, 1.3, 0], [-3.0, 2.8, 0]]} color="#F59E0B" active={isOn('CTRL')} dashed />
      <BusWire3D points={[[-0.8, 0.8, 0], [1.05, 0.8, 0]]} color="#06B6D4" active={isOn('ALU')} />
      <BusWire3D points={[[0.7, 0.2, 0], [1.05, 0.2, 0]]} color="#06B6D4" active={isOn('MUX_ALUSRC')} />
      <BusWire3D points={[[2.95, 0.6, 0], [3.8, 0.6, 0]]} color="#06B6D4" active={isOn('DMEM')} />
      <BusWire3D points={[[6.0, 0.6, 0], [6.75, 0.6, 0]]} color="#10B981" active={sig.MemRead === 1} />
      <BusWire3D
        points={[
          [2.95, 0.0, 0.3],
          [3.6, -1.2, 0.5],
          [6.75, -1.2, 0.5],
          [6.75, 0.2, 0],
        ]}
        color="#10B981"
        active={sig.RegWrite === 1 && sig.MemRead === 0}
      />
      {/* WriteBack return to RF */}
      <BusWire3D
        points={[
          [7.65, 0.6, 0],
          [7.65, -2.5, 0.2],
          [-2.0, -2.5, 0.2],
          [-2.0, -0.65, 0],
        ]}
        color="#10B981"
        active={sig.RegWrite === 1}
        packetLabel={sig.RegWrite === 1 ? `x${cur.instruction.rd}=${cur.writeBackData}` : undefined}
      />
      {/* Branch control & PCSrc */}
      <BusWire3D
        points={[
          [-0.6, 2.8, 0.2],
          [3.6, 2.8, 0.2],
        ]}
        color="#F59E0B"
        active={sig.Branch === 1}
        dashed
      />
      <BusWire3D
        points={[
          [4.2, 3.25, 0],
          [4.2, 3.65, 0],
          [-7.6, 3.65, 0],
          [-7.6, 1.7, 0],
        ]}
        color={sig.PCSrc === 1 ? '#10B981' : '#06B6D4'}
        active
        packetLabel={sig.PCSrc === 1 ? 'BTA' : 'PC+4'}
      />
    </group>
  );
}

function Pipelined5Stage3D() {
  const riscvPresetId = useSimStore((s) => s.riscvPresetId);
  const customCode = useSimStore((s) => s.customCode);
  const cycleIndex = useSimStore((s) => s.cycleIndex);

  const states = useMemo(() => {
    const p = getActiveRiscvPreset(riscvPresetId);
    return simulatePipelineProgram(customCode, p.initialRegs, p.initialMem);
  }, [riscvPresetId, customCode]);

  const cur = states[Math.min(cycleIndex, Math.max(0, states.length - 1))];
  if (!cur) return null;

  const { stages, forwarding, loadUseStall } = cur;
  const stageX = { IF: -6.8, ID: -3.4, EX: 0, MEM: 3.4, WB: 6.8 };
  const wallX = [-5.1, -1.7, 1.7, 5.1];
  const wallNames = ['IF/ID', 'ID/EX', 'EX/MEM', 'MEM/WB'];

  const slotLabel = (st: 'IF' | 'ID' | 'EX' | 'MEM' | 'WB') => {
    const s = stages[st];
    if (!s.inst) return '— (trống)';
    if (s.inst.isBubble) return 'BUBBLE (NOP)';
    return s.inst.raw;
  };

  return (
    <group position={[0, 0.3, 0]}>
      <Text position={[0, 4.7, -0.8]} fontSize={0.42} color="#E2E8F0" anchorX="center">
        {`Pipeline 5 tầng — Chu kỳ CC${cur.cycle}`}
      </Text>
      <Text
        position={[0, 4.1, -0.8]}
        fontSize={0.22}
        color={loadUseStall ? '#EF4444' : forwarding.exHazard || forwarding.memHazard ? '#F59E0B' : '#06B6D4'}
        anchorX="center"
      >
        {loadUseStall
          ? '🛑 Load-Use Hazard Detected! Stall PC & IF/ID → Chèn Bubble (NOP)'
          : `ForwardA = ${forwarding.forwardA}  |  ForwardB = ${forwarding.forwardB}  |  rd đi kèm ID/EX → EX/MEM → MEM/WB`}
      </Text>

      {/* Stage zone floor labels */}
      {(['IF', 'ID', 'EX', 'MEM', 'WB'] as const).map((st) => {
        const isBubble = Boolean(stages[st].inst?.isBubble);
        const hasInst = Boolean(stages[st].inst);
        return (
          <group key={st} position={[stageX[st], 0.9, 0]}>
            <Text position={[0, 2.35, 0]} fontSize={0.38} color={isBubble ? '#EF4444' : hasInst ? '#67E8F9' : '#475569'} anchorX="center">
              {st}
            </Text>

            {/* Stage Main Hardware Block */}
            <HardwareBlock3D
              position={[0, 0.25, 0]}
              size={[2.3, 2.2, 1.0]}
              label={st === 'IF' ? 'Instr.\nMemory' : st === 'ID' ? 'Registers\n(RF)' : st === 'EX' ? 'ALU' : st === 'MEM' ? 'Data\nMemory' : 'Write\nBack'}
              sublabel={slotLabel(st)}
              color={isBubble ? '#450a0a' : '#111827'}
              active={hasInst && !isBubble}
              hazard={isBubble || (st === 'ID' && loadUseStall)}
              activeColor={st === 'WB' ? '#10B981' : '#06B6D4'}
              tooltip={{
                title: `Tầng ${st}`,
                subtitle: slotLabel(st),
                description:
                  st === 'EX'
                    ? `ForwardA=${forwarding.forwardA}, ForwardB=${forwarding.forwardB}. ALU Result=${stages.EX.aluResult ?? '—'}`
                    : `Thanh ghi đích rd = x${stages[st].rd}`,
              }}
            />

            {/* Floating Bubble Cloud indicator when NOP */}
            {isBubble && (
              <mesh position={[0, 1.85, 0.3]}>
                <dodecahedronGeometry args={[0.38, 0]} />
                <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.2} wireframe />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 4 Glowing Vertical Pipeline Registers: IF/ID, ID/EX, EX/MEM, MEM/WB */}
      {wallX.map((x, idx) => (
        <group key={wallNames[idx]} position={[x, 1.15, 0]}>
          <mesh>
            <boxGeometry args={[0.26, 3.6, 1.55]} />
            <meshStandardMaterial
              color="#0ea5e9"
              emissive={idx === 0 && loadUseStall ? '#EF4444' : '#06B6D4'}
              emissiveIntensity={idx === 0 && loadUseStall ? 0.9 : 0.4}
              transparent
              opacity={0.72}
            />
          </mesh>
          <Text position={[0, 2.15, 0]} fontSize={0.22} color={idx === 0 && loadUseStall ? '#FCA5A5' : '#67E8F9'} anchorX="center">
            {wallNames[idx]}
          </Text>
          {idx >= 1 && (
            <Text position={[0, -2.0, 0]} fontSize={0.16} color="#FCD34D" anchorX="center">
              {`rd=x${idx === 1 ? stages.ID.rd : idx === 2 ? stages.EX.rd : stages.MEM.rd}`}
            </Text>
          )}
        </group>
      ))}

      {/* Forwarding Unit & Hazard Detection Unit below EX/ID */}
      <HardwareBlock3D
        position={[0.1, -1.75, 0.2]}
        size={[3.2, 0.95, 0.8]}
        label="Forwarding Unit"
        sublabel={`FwdA=${forwarding.forwardA}  FwdB=${forwarding.forwardB}`}
        active={forwarding.exHazard || forwarding.memHazard}
        activeColor="#F59E0B"
        tooltip={{
          title: 'Forwarding Unit (Chuyển tiếp dữ liệu)',
          description: 'So sánh EX/MEM.rd và MEM/WB.rd với ID/EX.rs1/rs2 để bypass thẳng về đầu vào ALU.',
        }}
      />
      <HardwareBlock3D
        position={[-3.4, -1.75, 0.2]}
        size={[2.9, 0.95, 0.8]}
        label="Hazard Detection"
        sublabel={loadUseStall ? 'STALL = 1' : 'STALL = 0'}
        active={loadUseStall}
        hazard={loadUseStall}
        tooltip={{
          title: 'Hazard Detection Unit',
          description: 'Phát hiện Load-Use Hazard: ID/EX.MemRead && (rd == rs1 || rd == rs2) → Stall & chèn NOP.',
        }}
      />

      {/* Horizontal forward stage wires */}
      <BusWire3D points={[[-5.6, 1.15, 0], [-4.5, 1.15, 0]]} color="#06B6D4" active={Boolean(stages.IF.inst)} />
      <BusWire3D points={[[-2.2, 1.15, 0], [-1.15, 1.15, 0]]} color="#06B6D4" active={Boolean(stages.ID.inst)} />
      <BusWire3D points={[[1.15, 1.15, 0], [2.25, 1.15, 0]]} color="#06B6D4" active={Boolean(stages.EX.inst)} />
      <BusWire3D points={[[4.55, 1.15, 0], [5.65, 1.15, 0]]} color="#10B981" active={Boolean(stages.MEM.inst)} />

      {/* EX/MEM -> ALU Forwarding Arc (Forward = 10) */}
      <BusWire3D
        points={[
          [1.7, 0.2, 0.75],
          [1.7, -0.95, 1.0],
          [-0.95, -0.95, 1.0],
          [-0.95, 0.75, 0.75],
        ]}
        color="#F59E0B"
        active={forwarding.forwardA === '10' || forwarding.forwardB === '10'}
        packetCount={2}
        packetLabel="Fwd=10 (EX/MEM)"
      />

      {/* MEM/WB -> ALU Forwarding Arc (Forward = 01) */}
      <BusWire3D
        points={[
          [5.1, 0.1, 0.9],
          [5.1, -2.7, 1.2],
          [-1.15, -2.7, 1.2],
          [-1.15, 0.65, 0.75],
        ]}
        color="#10B981"
        active={forwarding.forwardA === '01' || forwarding.forwardB === '01'}
        packetCount={2}
        packetLabel="Fwd=01 (MEM/WB)"
      />
    </group>
  );
}

export function RiscvDatapathScene() {
  const mode = useSimStore((s) => s.mod3SubMode);
  if (mode === 'pipeline') return <Pipelined5Stage3D />;
  return <SingleCycleOrMulti3D isMulti={mode === 'multicycle'} />;
}
