// Sample cell story: two real UR5e robots from the O2AC dataset (MIT). The files are real; the story order is staged.
// Pure data (no Forge APIs), so local tools can build the same backups (tools/sample-zip.mjs).
import { zipSync } from 'fflate';
import * as D from './sample-data.js';

const b64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));
export const zip = (files) => zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [`programs/${k}`, b64(v)])));

export const MACHINES = [
  { id: 'robot-a', name: 'Robot A', model: 'UR5e', serial: '20205500180', cell: 'Cell 1 · bearing plate assembly' },
  { id: 'robot-b', name: 'Robot B', model: 'UR5e', serial: '20205500607', cell: 'Cell 2 · pulley assembly' },
];

// Robot A: signed off with a_bot's free_default installation; the gripper change brings a_bot's wrs2020.10 installation.
export const ROBOT_A_SIGNED = { 'default.installation': D.A_BOT_FREE_DEFAULT_INSTALLATION, 'bearing_plate_full.urp': D.A_BEARING_PLATE, 'taskboard_pulley.urp': D.A_TASKBOARD_PULLEY };
export const ROBOT_B_SIGNED = { 'default.installation': D.B_BOT_DEFAULT_INSTALLATION, 'pulley_v3.urp': D.B_PULLEY_SIGNED, 'shaft_v3.urp': D.B_SHAFT, 'bearing_insert.urp': D.B_BEARING_INSERT };

export const STEPS = [
  {
    title: 'Night backup from Robot B',
    detail: 'Emergency-stop and reduced-mode inputs were unassigned, the reduced-mode speed limit was raised, and program pulley_v3 was sped up.',
    machine: 'robot-b',
    files: { ...ROBOT_B_SIGNED, 'default.installation': D.B_BOT_FREE_DEFAULT_INSTALLATION, 'pulley_v3.urp': D.B_PULLEY_NIGHT },
  },
  {
    title: 'Next backup from Robot B',
    detail: 'The safety configuration is back at sign-off. pulley_v3 keeps its faster moves.',
    machine: 'robot-b',
    files: { ...ROBOT_B_SIGNED, 'pulley_v3.urp': D.B_PULLEY_NIGHT },
  },
  {
    title: 'Backup from Robot A after a gripper change',
    detail: 'A lighter gripper was fitted (payload 1.27 kg to 1 kg, new centre of gravity) and a two-channel safeguard stop reset input was added.',
    machine: 'robot-a',
    files: { ...ROBOT_A_SIGNED, 'default.installation': D.A_BOT_WRS2020_INSTALLATION },
  },
];

