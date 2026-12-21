// The rules that decide how a difference is treated. Every change the engine reports names one of these rules.
// Categories: safety (needs safety sign-off), behaviour (owner review), info (logged, accepted automatically).
// Sources are listed in EVIDENCE.md with links; `source` here is the short reference shown in the app.

export const CATEGORY = { SAFETY: 'safety', BEHAVIOUR: 'behaviour', INFO: 'info' };

export const RULES = {
  'UR-SAFETY-CHECKSUM': {
    category: CATEGORY.SAFETY,
    title: 'Safety checksum',
    why: 'The safety checksum identifies the safety configuration the robot is running. A different checksum means it is not the configuration that was signed off.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2.3.1 Safety Checksum',
  },
  'UR-SAFETY-LIMITS': {
    category: CATEGORY.SAFETY,
    title: 'Safety limits',
    why: 'These are the limits the robot safety system enforces. The risk assessment was made with the signed-off values.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2.6 Software Safety Limits; Regulation (EU) 2023/1230, Annex III 1.2.1(d)',
  },
  'UR-SAFETY-JOINTS': {
    category: CATEGORY.SAFETY,
    title: 'Joint limits',
    why: 'Joint speed and position limits are enforced by the safety system and define how far and how fast each joint may move.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2.6.2 Joint Limits',
  },
  'UR-SAFETY-PLANES': {
    category: CATEGORY.SAFETY,
    title: 'Safety planes',
    why: 'Safety planes limit where the tool and elbow may go. A changed or disabled plane changes the protected space around people and equipment.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2.8 Software Safety Restrictions',
  },
  'UR-SAFETY-TOOL': {
    category: CATEGORY.SAFETY,
    title: 'Tool limits',
    why: 'Tool position and orientation limits are part of the safety configuration and protect people from the tool.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2.8.1 Tool Direction Restriction and 2.8.2 Tool Position Restriction',
  },
  'UR-SAFETY-IO': {
    category: CATEGORY.SAFETY,
    title: 'Safety inputs and outputs',
    why: 'Safety inputs connect external safety devices such as emergency stops, light curtains and door switches. If an input is no longer assigned, the device wired to it no longer acts on the robot.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2.7 Safety I/O',
  },
  'UR-SAFETY-OTHER': {
    category: CATEGORY.SAFETY,
    title: 'Other safety settings',
    why: 'This setting is part of the safety configuration that was signed off.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2 Software Safety Configuration',
  },
  'UR-PAYLOAD': {
    category: CATEGORY.SAFETY,
    title: 'Payload',
    why: 'The robot needs the payload mass, centre of gravity and inertia to move as intended. Universal Robots warns that wrong payload settings stop the arm working correctly and can lead to injury, so the payload must match the tool fitted.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 5.2 Payload; Universal Robots UR5e User Manual (PolyScope 5), 7 First Boot (payload caution)',
  },
  'UR-TCP': {
    category: CATEGORY.SAFETY,
    title: 'Tool centre point',
    why: 'The robot moves the tool by its tool centre point (TCP), and safety planes are boundaries for the TCP. A different TCP changes where the tool actually goes.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 5.1 TCP Configuration and 2.8 Software Safety Restrictions',
  },
  'UR-SAFE-HOME': {
    category: CATEGORY.SAFETY,
    title: 'Safe home',
    why: 'The safe home position is a safety function that other equipment may rely on.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 2.9 Safe Home Position',
  },
  'UR-SOFTWARE': {
    category: CATEGORY.SAFETY,
    title: 'Robot software version',
    why: 'The robot software, which includes the safety system, is a different version than at sign-off. For new machinery, EU Machinery Regulation 2023/1230 asks for a log of the safety software versions uploaded.',
    source: 'Regulation (EU) 2023/1230, Annex III 1.1.9 and 1.2.1(f)',
  },
  'UR-FEATURES': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Features',
    why: 'Program movements can be taught relative to a feature, such as a table or a machine. Changing the feature moves every movement taught relative to it.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 5.16 Features (Using a Feature)',
  },
  'UR-STARTUP': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Start-up program',
    why: 'The robot loads or starts a different program at power-up. With auto load, auto start and auto initialize on, it runs that program as soon as the control box is powered up.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 5.6 Startup',
  },
  'UR-INSTALLATION-FILE': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Installation file',
    why: 'An installation file was added or removed. Programs that use it behave differently.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 5 Installation Tab',
  },
  'UR-MOTION-SPEED': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Motion speed',
    why: 'The program moves at a different speed or acceleration than signed off. A faster robot needs more time and distance to stop, which is why the safety limits on stopping time and distance also cap robot speed. Slower motion changes cycle time.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 4.7.1 Move and 2.6.1 Robot Limits',
  },
  'UR-WAYPOINT-MOVED': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Waypoint moved',
    why: 'The robot now passes through a different position, which may bring it closer to people, fixtures or other equipment.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 4.7.2 Waypoints',
  },
  'UR-MOTION-STRUCTURE': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Motion added, removed or changed',
    why: 'The robot follows a different path than signed off.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 4.7.1 Move',
  },
  'UR-PROGRAM-LOGIC': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Program logic',
    why: 'The program makes different decisions, waits differently or drives tools and outputs differently.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 4.7 Basic program nodes and 4.8 Advanced program nodes',
  },
  'UR-PROGRAM-FILE': {
    category: CATEGORY.BEHAVIOUR,
    title: 'Program added or removed',
    why: 'A program was added to or removed from the robot since sign-off.',
    source: 'Universal Robots PolyScope 5 Software Handbook (SW 5.26), 4 Program Tab',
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
