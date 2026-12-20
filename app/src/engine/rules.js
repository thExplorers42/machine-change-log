// The rules that decide how a difference is treated. Every change the engine reports names one of these rules.
// Categories: safety (needs safety sign-off), behaviour (owner review), info (logged, accepted automatically).
// Sources are listed in EVIDENCE.md with links; `source` here is the short reference shown in the app.

export const CATEGORY = { SAFETY: 'safety', BEHAVIOUR: 'behaviour', INFO: 'info' };

export const RULES = {
  'UR-SAFETY-CHECKSUM': {
    category: CATEGORY.SAFETY,
    title: 'Safety checksum',
    why: 'The safety checksum identifies the safety configuration the robot is running. A different checksum means it is not the configuration that was signed off.',
    source: 'Universal Robots user manual (e-Series): safety checksum',
  },
  'UR-SAFETY-LIMITS': {
    category: CATEGORY.SAFETY,
    title: 'Safety limits',
    why: 'These are the limits the robot safety system enforces. The risk assessment was made with the signed-off values.',
    source: 'Universal Robots user manual (e-Series): safety limits; ISO 10218-2 risk assessment',
  },
  'UR-SAFETY-JOINTS': {
    category: CATEGORY.SAFETY,
    title: 'Joint limits',
    why: 'Joint speed and position limits are enforced by the safety system and define how far and how fast each joint may move.',
    source: 'Universal Robots user manual (e-Series): joint limits',
  },
  'UR-SAFETY-PLANES': {
    category: CATEGORY.SAFETY,
    title: 'Safety planes',
    why: 'Safety planes limit where the tool and elbow may go. A changed or disabled plane changes the protected space around people and equipment.',
    source: 'Universal Robots user manual (e-Series): planes',
  },
  'UR-SAFETY-TOOL': {
    category: CATEGORY.SAFETY,
    title: 'Tool limits',
    why: 'Tool position and orientation limits are part of the safety configuration and protect people from the tool.',
    source: 'Universal Robots user manual (e-Series): tool position and tool direction limits',
  },
  'UR-SAFETY-IO': {
    category: CATEGORY.SAFETY,
    title: 'Safety inputs and outputs',
    why: 'Safety inputs connect external safety devices such as emergency stops, light curtains and door switches. If an input is no longer assigned, the device wired to it no longer acts on the robot.',
    source: 'Universal Robots user manual (e-Series): safety I/O',
  },
  'UR-SAFETY-OTHER': {
    category: CATEGORY.SAFETY,
    title: 'Other safety settings',
    why: 'This setting is part of the safety configuration that was signed off.',
    source: 'Universal Robots user manual (e-Series): safety configuration',
  },
  'UR-PAYLOAD': {
    category: CATEGORY.SAFETY,
    title: 'Payload',
    why: 'The robot uses the payload mass and centre of gravity when it controls motion and detects collisions. If they no longer match the tool, force and collision behaviour differ from what was assessed.',
    source: 'Universal Robots user manual (e-Series): payload',
  },
  'UR-TCP': {
    category: CATEGORY.SAFETY,
    title: 'Tool centre point',
    why: 'Tool speed and position limits are applied at the tool centre point. A different TCP moves the point where those limits are measured.',
    source: 'Universal Robots user manual (e-Series): TCP configuration',
  },
  'UR-SAFE-HOME': {
    category: CATEGORY.SAFETY,
    title: 'Safe home',
    why: 'The safe home position is a safety function that other equipment may rely on.',
    source: 'Universal Robots user manual (e-Series): safe home',
  },
  'UR-SOFTWARE': {
    category: CATEGORY.SAFETY,
    title: 'Robot software version',
    why: 'The robot software, which includes the safety system, is a different version than at sign-off. EU Machinery Regulation 2023/1230 asks for a log of safety software versions.',
    source: 'Regulation (EU) 2023/1230, Annex III 1.2.1(f)',
  },
  'UR-FEATURES': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Features',
    why: 'Waypoints taught relative to a feature move with it. Changing a feature moves every waypoint that uses it.',
    source: 'Universal Robots user manual (e-Series): features',
  },
  'UR-STARTUP': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Start-up program',
    why: 'The robot loads a different program, or loads it differently, when it starts.',
    source: 'Universal Robots user manual (e-Series): startup',
  },
  'UR-INSTALLATION-FILE': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Installation file',
    why: 'An installation file was added or removed. Programs that use it behave differently.',
    source: 'Universal Robots user manual (e-Series): installation',
  },
  'UR-MOTION-SPEED': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Motion speed',
    why: 'The program moves at a different speed or acceleration than signed off. Faster motion changes stopping distances and impact energy; slower motion changes cycle time.',
    source: 'Universal Robots user manual (e-Series): move node',
  },
  'UR-WAYPOINT-MOVED': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Waypoint moved',
    why: 'The robot now passes through a different position, which may bring it closer to people, fixtures or other equipment.',
    source: 'Universal Robots user manual (e-Series): waypoint node',
  },
  'UR-MOTION-STRUCTURE': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Motion added, removed or changed',
    why: 'The robot follows a different path than signed off.',
    source: 'Universal Robots user manual (e-Series): move node',
  },
  'UR-PROGRAM-LOGIC': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Program logic',
    why: 'The program makes different decisions, waits differently or drives tools and outputs differently.',
    source: 'Universal Robots user manual (e-Series): program nodes',
  },
  'UR-PROGRAM-FILE': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Program added or removed',
    why: 'A program was added to or removed from the robot since sign-off.',
    source: 'Universal Robots user manual (e-Series): programs',
  },
  'UR-RENAME': {
    category: CATEGORY.INFO,
    title: 'Renamed',
    why: 'Only a name changed. Positions and settings are the same.',
    source: 'Comparison of program structure',
  },
  'UR-FORMAT': {
    category: CATEGORY.INFO,
    title: 'File format',
    why: 'The setting appears in only one of the two files because they were saved by different software versions. The safety checksum is unchanged.',
    source: 'Comparison of safety checksum',
  },
  'UR-NAMES-COMMENTS': {
    category: CATEGORY.INFO,
    title: 'Names and comments',
    why: 'Names, comments or display settings changed. The robot behaves the same.',
    source: 'Comparison of program structure',
  },
  'FILE-CHANGED': {
    category: CATEGORY.INFO,
    title: 'Other file',
    why: 'A file that the app does not interpret changed.',
    source: 'File content hash (SHA-256)',
  },
};

export const rule = (id) => RULES[id];
